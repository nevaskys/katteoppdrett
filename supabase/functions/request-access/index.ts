import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { notifyOwner } from "npm:@lovable.dev/email-js@^0.12.0";

const BodySchema = z.object({
  email: z.string().trim().toLowerCase().email().max(255),
  fullName: z.string().trim().min(1).max(200),
  catteryName: z.string().trim().max(120).optional(),
  breeds: z.string().trim().max(200).optional(),
  trap: z.string().max(200).optional(),
});

/** The first thing a person should be told about their own answer. */
function validationMessage(fields: Record<string, string[] | undefined>) {
  if (fields.email?.length) return "Ugyldig e-postadresse";
  if (fields.fullName?.length) return "Skriv inn fullt navn";
  return "Ugyldig skjema";
}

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
    if (!parsed.success) return json({ error: validationMessage(parsed.error.flatten().fieldErrors) }, 400);
    const { email, fullName, trap } = parsed.data;
    const catteryName = parsed.data.catteryName || null;
    const breeds = parsed.data.breeds || null;

    // A hidden field people leave empty: a bot gets the same answer, and nothing is stored or sent.
    if (trap) return json({ success: true });

    const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const id = crypto.randomUUID();
    const { error } = await admin.from("access_requests").insert({ id, email, full_name: fullName, cattery_name: catteryName, breeds });
    if (error) {
      // Already on the list: answer as a success, without a second e-mail.
      if (error.code === "23505") return json({ success: true });
      console.error("access request insert failed", error.message);
      return json({ error: "Kunne ikke lagre interessen. Prøv igjen." }, 500);
    }

    const result = await notifyOwner(
      {
        subject: "Ny interessemelding i BreedingBoard",
        text: `E-post: ${email}\nNavn: ${fullName}\nKatteri: ${catteryName ?? "(ikke oppgitt)"}\nRaser: ${breeds ?? "(ikke oppgitt)"}\n\nSend invitasjon fra Innstillinger i appen.`,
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
