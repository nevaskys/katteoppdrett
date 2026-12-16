import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { notifyOwner } from "npm:@lovable.dev/email-js@^0.12.0";

const BodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  catteryName: z.string().trim().max(120).optional(),
  trap: z.string().max(200).optional(),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Public: a visitor asks for access from the front page. It only stores the request; an account
// still comes from the administrator's invitation.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Ikke støttet" }, 405);

  try {
    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ error: "Ugyldig e-postadresse", fields: parsed.error.flatten().fieldErrors }, 400);
    const { email, trap } = parsed.data;
    const catteryName = parsed.data.catteryName || null;

    // A hidden field people leave empty: a bot gets the same answer, and nothing is stored or sent.
    if (trap) return json({ success: true });

    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const id = crypto.randomUUID();
    const { error } = await admin.from("access_requests").insert({ id, email, cattery_name: catteryName });
    if (error) {
      // Already on the list: answer as a success, without a second e-mail.
      if (error.code === "23505") return json({ success: true });
      console.error("access request insert failed", error.message);
      return json({ error: "Kunne ikke lagre interessen. Prøv igjen." }, 500);
    }

    const result = await notifyOwner(
      {
        subject: "Ny interessemelding i BreedingBoard",
        text: `E-post: ${email}\nKatteri: ${catteryName ?? "(ikke oppgitt)"}\n\nSend invitasjon fra Innstillinger i appen.`,
        replyTo: email,
      },
      { apiKey: Deno.env.get("LOVABLE_API_KEY"), idempotencyKey: `access-request-${id}` },
    );
    console.log("owner notification", JSON.stringify(result));

    return json({ success: true });
  } catch (e) {
    console.error("request-access error", e);
    return json({ error: "Noe gikk galt" }, 500);
  }
});
