import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const BodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  redirectTo: z.string().url().max(500),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// New accounts exist only through this function: sign-up is closed, and only an administrator may invite.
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

    const { data: isAdmin, error: roleError } = await caller.rpc("has_role", { _user_id: userId, _role: "admin" });
    if (roleError || isAdmin !== true) return json({ error: "Bare administrator kan invitere" }, 403);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Ugyldig e-postadresse", fields: parsed.error.flatten().fieldErrors }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
      redirectTo: parsed.data.redirectTo,
    });
    if (error) {
      console.error(`invite failed [${error.status}]: ${error.message}`);
      const already = /already.*registered|already exists/i.test(error.message);
      return json(
        { error: already ? "Denne e-postadressen har allerede en konto" : `Kunne ikke sende invitasjonen: ${error.message}` },
        already ? 409 : error.status ?? 500,
      );
    }
    // Someone who asked for access from the front page is now invited.
    const { error: markError } = await admin
      .from("access_requests")
      .update({ status: "invited" })
      .eq("email", parsed.data.email);
    if (markError) console.error("could not mark access request", markError.message);
    return json({ success: true });
  } catch (e) {
    console.error("invite-breeder error", e);
    return json({ error: "Noe gikk galt" }, 500);
  }
});
