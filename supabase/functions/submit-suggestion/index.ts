import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { notifyOwner } from "npm:@lovable.dev/email-js@^0.12.0";

const BodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).optional(),
  category: z.enum(["feature", "improvement", "bug", "general"]).default("general"),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// A signed-in breeder sends feedback. The row is stored in `suggestions` and the project's owner
// gets one e-mail about it.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Ikke støttet" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ error: "Autentisering påkrevd" }, 401);

    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const caller = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") ?? "", {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: userError } = await caller.auth.getUser();
    if (userError || !user) return json({ error: "Ugyldig autentisering" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Ugyldig forslag" }, 400);
    const { title, description, category } = parsed.data;

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const id = crypto.randomUUID();
    const { error } = await admin.from("suggestions").insert({
      id,
      user_id: user.id,
      title,
      description: description || null,
      category,
    });
    if (error) {
      console.error("suggestion insert failed", error.message);
      return json({ error: "Kunne ikke lagre forslaget. Prøv igjen." }, 500);
    }

    const result = await notifyOwner(
      {
        subject: "Nytt forslag i BreedingBoard",
        text: `Tittel: ${title}\nKategori: ${category}\n\n${description || "(ingen beskrivelse)"}\n\nFra: ${user.email ?? user.id}`,
        replyTo: user.email ?? undefined,
      },
      { apiKey: Deno.env.get("LOVABLE_API_KEY"), idempotencyKey: `suggestion-${id}` },
    );
    console.log("owner notification", JSON.stringify(result));

    return json({ success: true });
  } catch (e) {
    console.error("submit-suggestion error", e);
    return json({ error: "Noe gikk galt" }, 500);
  }
});
