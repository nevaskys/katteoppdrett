import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.21";
import type {} from "../_shared/ai-gateway/models.d.ts";
import { consumeReading, QUOTA_MESSAGE } from "../_shared/quota.ts";

const DateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional();

const BodySchema = z.object({
  imageData: z.string().startsWith("data:image/").max(8_000_000).optional(),
  fileData: z.string().startsWith("data:application/pdf;base64,").max(12_000_000).optional(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  litterName: z.string().max(200).nullable().optional(),
  kittens: z.array(z.string().max(100)).max(30).default([]),
  /** The breeder's litters, so rows the note marks with a litter or mother can be placed there */
  litters: z.array(z.object({
    id: z.string().uuid(),
    name: z.string().max(200),
    mother: z.string().max(200).nullable().optional(),
    father: z.string().max(200).nullable().optional(),
    birthDate: DateSchema,
  })).max(200).default([]),
}).refine((body) => !!body.imageData !== !!body.fileData, {
  message: "Send enten et bilde eller en PDF",
  path: ["imageData"],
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
        required: ["litter", "label", "days", "note"],
        properties: {
          litter: { type: ["string", "null"] },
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
    const { imageData, fileData, birthDate, litterName, kittens, litters } = parsed.data;

    if (!(await consumeReading(claims.claims.sub as string, "kitten-note"))) return json({ success: false, error: QUOTA_MESSAGE }, 200);

    const today = new Date().toISOString().slice(0, 10);
    const litterList = litters
      .map((l, i) =>
        `K${i + 1}: «${l.name}»${l.mother ? `, mor: ${l.mother}` : ""}${l.father ? `, far: ${l.father}` : ""}${l.birthDate ? `, født ${l.birthDate}` : ""}`
      )
      .join("\n");
    const prompt = `${fileData ? "PDF-en" : "Bildet"} viser et notat fra en katteoppdretter om kattungene i ett eller flere kull. Det kan være håndskrevet eller en tabell fra PC${fileData ? ", og kan gå over flere sider: les alle sidene" : ""}.${litterName ? ` Notatet ble lastet opp fra kullet «${litterName}».` : ""}

Oftest er det en vekttabell: én rad per kattunge (ofte kalt etter fargen på halsbåndet, f.eks. RØD, GRØNN, BLÅ) og én kolonne per dato. I hver rute står vekten i gram. Flere veiinger samme dag er skilt med skråstrek, f.eks. "97/94/96". En strek ("—" eller "-") betyr at den veiingen ikke ble gjort: hopp over den.

${birthDate ? `Kullet notatet ble lastet opp fra, er født ${birthDate}. ` : ""}Dagens dato er ${today}. Datoer i notatet mangler ofte år ("26.11", "01.12"): finn året ut fra fødselsdatoen, slik at datoene ligger på eller etter fødselsdatoen og ikke i fremtiden. En kolonne merket "F." er fødselsdatoen.
${kittens.length ? `Kattungene som allerede er registrert på kullet heter: ${kittens.join(", ")}. Når en rad tydelig gjelder en av dem, bruk nøyaktig det navnet som label.` : ""}

Regler:
- Én rad i svaret per kattunge i notatet, i samme rekkefølge. "label" er navnet slik det står.
- "days": én post per dato som har minst én vekt for den kattungen. "date" skrives yyyy-MM-dd. "weights" er alle veiingene den dagen i rekkefølgen de står, som heltall i gram.
- Tomme ruter utelates. Ikke finn på tall. Les hvert siffer nøye, og bruk nabodagene som kontroll: en nyfødt kattunge veier typisk 60–200 g de første ukene og endrer seg lite fra dag til dag.
- "litter": hvilket kull raden hører til. ${litterList ? `Oppdretterens kull er:
${litterList}
Sett "litter" til koden (f.eks. "K2") BARE når notatet selv skriver hvilket kull raden gjelder: kullnavnet, navnet på mor (og eventuelt far) eller kullets fødselsdato står som overskrift eller ved raden, og det passer med nøyaktig ett kull i listen. En overskrift gjelder radene under den, frem til neste overskrift. Du skal ALDRI gjette kull ut fra kattungenavn, farger, vekter eller hvilke datoer som er veid. Står det ikke hvilket kull raden gjelder, eller passer det med flere eller ingen kull: sett "litter" til null.
Når en rad har fått et kull, bruk det kullets fødselsdato til å finne riktig år.` : `Sett alltid "litter" til null.`}
- "note": annen tekst som er skrevet om akkurat den kattungen (f.eks. "fikk tillegg", "slapp"), ordrett. null hvis det ikke står noe.
- "comment": kort beskjed på norsk hvis noe var uleselig eller usikkert, ellers null.`;

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: prompt },
            fileData
              ? { type: "input_file" as const, filename: "notat.pdf", file_data: fileData }
              : { type: "input_image" as const, image_url: imageData!, detail: "high" as const },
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

    const result = JSON.parse(text) as {
      rows: { litter: string | null; label: string; days: unknown[]; note: string | null }[];
      comment: string | null;
    };
    // The model answers with the short codes from the prompt; only litters the caller sent can come back.
    const rows = result.rows.map(({ litter, ...row }) => {
      const index = litter ? Number(litter.trim().replace(/^K/i, "")) - 1 : -1;
      return { ...row, litterId: Number.isInteger(index) && litters[index] ? litters[index].id : null };
    });
    return json({ success: true, data: { rows, comment: result.comment } });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("parse-kitten-note gateway error", JSON.stringify(error.toJSON()));
      const message = error.code === "payment_required"
        ? "Det er ikke nok kreditter til å lese notatet"
        : error.code === "rate_limited"
        ? "For mange forespørsler akkurat nå, prøv igjen om litt"
        : "Kunne ikke lese notatet";
      return json({ success: false, error: message }, error.httpStatus ?? 500);
    }
    console.error("parse-kitten-note error", error);
    return json({ success: false, error: "Kunne ikke lese notatet" }, 500);
  }
});
