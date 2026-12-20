import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const BodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("invite"),
    catId: z.string().uuid(),
    name: z.string().trim().min(1).max(120),
    email: z.string().trim().toLowerCase().email().max(255),
    redirectTo: z.string().url().max(500),
  }),
  z.object({ action: z.literal("revoke"), shareId: z.string().uuid() }),
]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// A breeder shares one of their own female cats with a foster home, or takes the access back.
// Shares and foster-only accounts are written only here, never from the browser.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Autentisering påkrevd" }, 401);
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claims, error: claimsError } = await caller.auth.getClaims(authHeader.replace("Bearer ", ""));
    const userId = claims?.claims?.sub;
    if (claimsError || !userId) return json({ error: "Ugyldig autentisering" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Kontroller navn og e-postadresse", fields: parsed.error.flatten().fieldErrors }, 400);
    const body = parsed.data;

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: callerIsFoster } = await admin.from("foster_accounts").select("user_id").eq("user_id", userId).maybeSingle();
    if (callerIsFoster) return json({ error: "En fôrvert kan ikke dele videre" }, 403);

    if (body.action === "revoke") {
      const { data: share } = await admin.from("foster_shares").select("id, foster_user_id")
        .eq("id", body.shareId).eq("owner_id", userId).maybeSingle();
      if (!share) return json({ error: "Fant ikke delingen" }, 404);
      const { error: deleteError } = await admin.from("foster_shares").delete().eq("id", share.id).eq("owner_id", userId);
      if (deleteError) throw deleteError;

      // A foster-only account with nothing left shared is removed, with its name and e-mail.
      let accountRemoved = false;
      const { count } = await admin.from("foster_shares").select("id", { count: "exact", head: true }).eq("foster_user_id", share.foster_user_id);
      const { data: fosterOnly } = await admin.from("foster_accounts").select("user_id").eq("user_id", share.foster_user_id).maybeSingle();
      if ((count ?? 0) === 0 && fosterOnly) {
        const { error: userError } = await admin.auth.admin.deleteUser(share.foster_user_id);
        if (userError) console.error(`could not remove foster account: ${userError.message}`);
        else {
          await admin.from("foster_accounts").delete().eq("user_id", share.foster_user_id);
          accountRemoved = true;
        }
      }
      return json({ success: true, accountRemoved });
    }

    const { data: cat } = await admin.from("cats").select("id, gender").eq("id", body.catId).eq("user_id", userId).maybeSingle();
    if (!cat) return json({ error: "Fant ikke katten" }, 404);
    if (cat.gender !== "female") return json({ error: "Bare hunnkatter kan deles med fôrvert" }, 400);

    const { data: existingId, error: lookupError } = await admin.rpc("user_id_by_email", { _email: body.email });
    if (lookupError) throw lookupError;
    let fosterId = existingId as string | null;
    let invited = false;

    if (fosterId) {
      if (fosterId === userId) return json({ error: "Du kan ikke dele med deg selv" }, 400);
      const { data: isFoster } = await admin.from("foster_accounts").select("user_id").eq("user_id", fosterId).maybeSingle();
      // In the test period a foster home sees only what is shared and has no cattery of their own.
      if (!isFoster) return json({ error: "Denne e-postadressen har allerede en egen oppdretterkonto, og kan ikke være fôrvert i testperioden. Bruk en annen e-postadresse." }, 409);
    } else {
      const { data: created, error: inviteError } = await admin.auth.admin.inviteUserByEmail(body.email, { redirectTo: body.redirectTo });
      if (inviteError || !created?.user) {
        console.error(`foster invite failed: ${inviteError?.message}`);
        return json({ error: `Kunne ikke sende invitasjonen: ${inviteError?.message ?? "ukjent feil"}` }, inviteError?.status ?? 500);
      }
      fosterId = created.user.id;
      invited = true;
      const { error: markError } = await admin.from("foster_accounts").insert({ user_id: fosterId });
      if (markError) {
        // Without the marker the new account would be an ordinary breeder account.
        await admin.auth.admin.deleteUser(fosterId);
        throw markError;
      }
    }

    const { error: shareError } = await admin.from("foster_shares").insert({
      owner_id: userId, cat_id: cat.id, foster_user_id: fosterId, foster_name: body.name, foster_email: body.email,
    });
    if (shareError) {
      if (invited) {
        await admin.auth.admin.deleteUser(fosterId);
        await admin.from("foster_accounts").delete().eq("user_id", fosterId);
      }
      if (shareError.code === "23505") return json({ error: "Katten er allerede delt med denne fôrverten" }, 409);
      throw shareError;
    }
    return json({ success: true, invited });
  } catch (e) {
    console.error("foster-share error", e);
    return json({ error: "Noe gikk galt" }, 500);
  }
});
