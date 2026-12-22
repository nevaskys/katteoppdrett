import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.21";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { consumeReading, QUOTA_MESSAGE } from "../_shared/quota.ts";

const BodySchema = z.object({
  imageData: z.string().startsWith("data:image/").max(8_000_000).optional(),
  fileData: z.string().startsWith("data:application/pdf;base64,").max(12_000_000).optional(),
}).refine((body) => !!body.imageData !== !!body.fileData, {
  message: "Send enten et bilde eller en PDF",
  path: ["imageData"],
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const TEXT_KEYS = [
  "company", "policyholder", "insuranceType", "vetCover", "lifeCover", "breedingCover",
  "hiddenDefectsCover", "deductible", "reservations", "limitations",
] as const;
const DATE_KEYS = ["startDate", "renewalDate", "endDate"] as const;

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [...TEXT_KEYS, ...DATE_KEYS, "premium", "premiumPeriod", "waitingDays", "comment"],
  properties: {
    ...Object.fromEntries([...TEXT_KEYS, ...DATE_KEYS].map((key) => [key, { type: ["string", "null"] }])),
    premium: { type: ["number", "null"] },
    premiumPeriod: { type: ["string", "null"], enum: ["year", "month", "once", null] },
    waitingDays: { type: ["integer", "null"] },
    comment: { type: ["string", "null"] },
  },
};

// Identifiers must never reach the app, whatever the model returns.
const scrub = (value: unknown) =>
  typeof value === "string"
    ? value.replace(/(^|\D)\d{6}[ .-]?\d{5}(?=\D|$)/g, "$1[fjernet]").slice(0, 1500).trim() || null
    : null;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return json({ success: false, error: "Autentisering påkrevd" }, 401);
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claims, error: claimsError } = await supabase.auth.getClaims(authHeader.replace("Bearer ", ""));
    if (claimsError || !claims?.claims) return json({ success: false, error: "Ugyldig autentisering" }, 401);

    const parsed = BodySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json({ success: false, error: "Ugyldig forespørsel", fields: parsed.error.flatten().fieldErrors }, 400);
    const { imageData, fileData } = parsed.data;

    if (!(await consumeReading(claims.claims.sub as string, "insurance"))) return json({ success: false, error: QUOTA_MESSAGE }, 200);

    const prompt = `${fileData ? "PDF-en" : "Bildet"} er et forsikringsbevis eller forsikringsvilkår for en katt, et kattekull eller en kattunge${fileData ? ", og kan gå over flere sider: les alle sidene" : ""}. Hent ut opplysningene under som forslag til en katteoppdretter, som selv kontrollerer dem mot dokumentet.

Personvern – dette er ufravikelig:
- Ta ALDRI med polisenummer, avtalenummer, kundenummer, fødselsnummer, personnummer, kontonummer, adresse, telefonnummer eller e-postadresse, verken i egne felt eller inne i en tekst.
- "policyholder" er bare navnet på forsikringstakeren, ingenting annet.

Felt (bruk null når dokumentet ikke sier noe – ikke gjett):
- company: forsikringsselskapet.
- policyholder: forsikringstakers navn.
- insuranceType: hva slags forsikring det er, slik dokumentet kaller den.
- vetCover: veterinærdekning (forsikringssum, hva som dekkes), kort.
- lifeCover: livsforsikring (forsikringssum), kort.
- breedingCover: avlsforsikring / avlsdekning, kort.
- hiddenDefectsCover: dekning for skjulte feil, kort.
- deductible: egenandel(er) slik de står, f.eks. "1 500 kr + 20 %".
- premium: premien som et tall i kroner, uten tekst.
- premiumPeriod: "year" for årspremie, "month" for månedspremie, "once" for engangsbeløp.
- startDate: datoen forsikringen gjelder fra, yyyy-MM-dd.
- waitingDays: karenstid i antall dager (hele dager).
- renewalDate: hovedforfall / fornyelsesdato, yyyy-MM-dd.
- endDate: datoen forsikringen utløper eller opphører, yyyy-MM-dd. null hvis den fornyes løpende.
- reservations: reservasjoner og unntak som er skrevet inn for akkurat dette dyret, ordrett og kort.
- limitations: andre begrensninger (aldersgrenser, maksbeløp, tidsbegrensninger), kort.
- comment: kort beskjed på norsk hvis noe var uleselig eller usikkert, ellers null.

Skriv på norsk og gjengi det dokumentet sier. Ikke tolk vilkårene og ikke lov noe om dekning.`;

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            fileData
              ? { type: "input_file" as const, filename: "forsikring.pdf", file_data: fileData }
              : { type: "input_image" as const, image_url: imageData!, detail: "high" as const },
          ],
        },
      ],
      text: { format: { type: "json_schema", name: "insurance_document", schema: OUTPUT_SCHEMA, strict: true } },
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }
    if (!text) return json({ success: false, error: "Fikk ikke noe svar fra dokumentleseren" }, 502);

    const raw = JSON.parse(text) as Record<string, unknown>;
    const data: Record<string, unknown> = { comment: scrub(raw.comment) };
    for (const key of TEXT_KEYS) data[key] = scrub(raw[key]);
    for (const key of DATE_KEYS) data[key] = typeof raw[key] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw[key] as string) ? raw[key] : null;
    data.premium = typeof raw.premium === "number" && raw.premium > 0 ? raw.premium : null;
    data.premiumPeriod = ["year", "month", "once"].includes(raw.premiumPeriod as string) ? raw.premiumPeriod : null;
    data.waitingDays = Number.isInteger(raw.waitingDays) && (raw.waitingDays as number) > 0 ? raw.waitingDays : null;
    return json({ success: true, data });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("parse-insurance gateway error", JSON.stringify(error.toJSON()));
      const message = error.code === "payment_required"
        ? "Det er ikke nok kreditter til å lese dokumentet"
        : error.code === "rate_limited"
        ? "For mange forespørsler akkurat nå, prøv igjen om litt"
        : "Kunne ikke lese dokumentet";
      return json({ success: false, error: message }, error.httpStatus ?? 500);
    }
    console.error("parse-insurance error", error);
    return json({ success: false, error: "Kunne ikke lese dokumentet" }, 500);
  }
});
