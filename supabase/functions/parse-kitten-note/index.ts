import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.21";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { consumeReading, QUOTA_MESSAGE } from "../_shared/quota.ts";

const BodySchema = z.object({
  imageData: z.string().startsWith("data:image/").max(8_000_000),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  litterName: z.string().max(200).nullable().optional(),
  kittens: z.array(z.string().max(100)).max(30).default([]),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["rows", "comment"],
  properties: {
    rows: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "days", "note"],
        properties: {
          label: { type: "string" },
          days: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["date", "weights"],
              properties: {
                date: { type: "string" },
                weights: { type: "array", items: { type: "integer" } },
              },
            },
          },
          note: { type: ["string", "null"] },
        },
      },
    },
    comment: { type: ["string", "null"] },
  },
};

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
    const { imageData, birthDate, litterName, kittens } = parsed.data;

    if (!(await consumeReading(claims.claims.sub as string, "kitten-note"))) return json({ success: false, error: QUOTA_MESSAGE }, 200);

    const today = new Date().toISOString().slice(0, 10);
    const prompt = `Bildet viser et notat fra en katteoppdretter om kattungene i et kull${litterName ? ` (${litterName})` : ""}. Det kan være håndskrevet eller en tabell fra PC.

Oftest er det en vekttabell: én rad per kattunge (ofte kalt etter fargen på halsbåndet, f.eks. RØD, GRØNN, BLÅ) og én kolonne per dato. I hver rute står vekten i gram. Flere veiinger samme dag er skilt med skråstrek, f.eks. "97/94/96". En strek ("—" eller "-") betyr at den veiingen ikke ble gjort: hopp over den.

${birthDate ? `Kullet er født ${birthDate}. ` : ""}Dagens dato er ${today}. Datoer i notatet mangler ofte år ("26.11", "01.12"): finn året ut fra fødselsdatoen, slik at datoene ligger på eller etter fødselsdatoen og ikke i fremtiden. En kolonne merket "F." er fødselsdatoen.
${kittens.length ? `Kattungene som allerede er registrert på kullet heter: ${kittens.join(", ")}. Når en rad tydelig gjelder en av dem, bruk nøyaktig det navnet som label.` : ""}

Regler:
- Én rad i svaret per kattunge i notatet, i samme rekkefølge. "label" er navnet slik det står.
- "days": én post per dato som har minst én vekt for den kattungen. "date" skrives yyyy-MM-dd. "weights" er alle veiingene den dagen i rekkefølgen de står, som heltall i gram.
- Tomme ruter utelates. Ikke finn på tall. Les hvert siffer nøye, og bruk nabodagene som kontroll: en nyfødt kattunge veier typisk 60–200 g de første ukene og endrer seg lite fra dag til dag.
- "note": annen tekst som er skrevet om akkurat den kattungen (f.eks. "fikk tillegg", "slapp"), ordrett. null hvis det ikke står noe.
- "comment": kort beskjed på norsk hvis noe var uleselig eller usikkert, ellers null.`;

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            { type: "input_image", image_url: imageData, detail: "high" },
          ],
        },
      ],
      text: {
        format: { type: "json_schema", name: "kitten_note", schema: OUTPUT_SCHEMA, strict: true },
      },
    });

    let text = "";
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
    }
    if (!text) return json({ success: false, error: "Fikk ikke noe svar fra bildeleseren" }, 502);

    return json({ success: true, data: JSON.parse(text) });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("parse-kitten-note gateway error", JSON.stringify(error.toJSON()));
      const message = error.code === "payment_required"
        ? "Det er ikke nok kreditter til å lese bildet"
        : error.code === "rate_limited"
        ? "For mange forespørsler akkurat nå, prøv igjen om litt"
        : "Kunne ikke lese bildet";
      return json({ success: false, error: message }, error.httpStatus ?? 500);
    }
    console.error("parse-kitten-note error", error);
    return json({ success: false, error: "Kunne ikke lese bildet" }, 500);
  }
});
