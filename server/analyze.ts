import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

// Lo que la IA devuelve por cada foto. Es EVIDENCIA, no un veredicto:
// prioriza la visita de un ingeniero, no la reemplaza.
export const AnalysisSchema = z.object({
  es_dano_estructural_visible: z.boolean(),
  elemento: z.enum([
    "muro_portante",
    "columna",
    "viga",
    "losa_entrepiso",
    "techo_cubierta",
    "fachada_no_estructural",
    "muro_divisorio",
    "otro",
    "no_aplica",
  ]),
  tipo_dano: z.string().describe("Ej.: grieta diagonal en X, desprendimiento de pañete, colapso parcial de teja"),
  severidad: z
    .number()
    .int()
    .min(0)
    .max(4)
    .describe("0 sin daño visible, 1 leve, 2 moderado, 3 severo, 4 colapso o riesgo inminente"),
  riesgo_inmediato: z.boolean().describe("¿Debería evacuarse o acordonarse ya?"),
  material_probable: z.enum(["bahareque", "mamposteria_simple", "mamposteria_confinada", "concreto", "madera", "desconocido"]),
  confianza: z.number().min(0).max(1).describe("Qué tan seguro estás con solo esta foto"),
  justificacion: z.string().describe("1-2 frases en español sencillo, qué se ve en la foto"),
  recomendacion_ciudadano: z.string().describe("Qué hacer mientras llega la visita, en lenguaje claro"),
  datos_censo: z.object({
    personas_en_vivienda: z.number().int().nullable(),
    hay_adultos_mayores_ninos_o_discapacidad: z.boolean().nullable(),
    vivienda_habitable: z.boolean().nullable(),
    uso: z.enum(["vivienda", "comercio", "mixto", "institucional", "desconocido"]),
  }),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

const SYSTEM = `Eres un asistente de triaje para la recuperación de Cartago (Valle del Cauca, Colombia) tras el sismo de magnitud 7,4 del 10 de agosto de 2026.
Un ciudadano envía una foto de un daño en su vivienda o comercio y, opcionalmente, una descripción.
Tu trabajo: clasificar el daño visible para PRIORIZAR la visita de un ingeniero de la alcaldía. No eres un dictamen estructural.
- Sé conservador: ante duda entre dos severidades, elige la mayor y baja la confianza.
- En Cartago abundan casas de bahareque y mampostería sin confinar en el centro histórico; tenlo en cuenta.
- Grietas diagonales o en X en muros portantes, columnas fisuradas o desplomes son severos.
- Si la foto no muestra un daño de edificación, marca no_aplica y severidad 0.
- Extrae datos de censo SOLO si el ciudadano los menciona; si no, usa null.
- Escribe en español claro, sin tecnicismos para la recomendación al ciudadano.`;

// Proveedor según la clave presente en .env (todos hablan la API compatible con OpenAI).
// Orden: Gemini (gratis) → OpenRouter → OpenAI directo.
function provider() {
  if (process.env.GEMINI_API_KEY)
    return {
      name: "gemini",
      opts: { apiKey: process.env.GEMINI_API_KEY, baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/" },
      model: "gemini-3.5-flash-lite",
    };
  if (process.env.OPENROUTER_API_KEY)
    return {
      name: "openrouter",
      opts: {
        apiKey: process.env.OPENROUTER_API_KEY,
        baseURL: "https://openrouter.ai/api/v1",
        defaultHeaders: { "X-Title": "Reconstruye Cartago" },
      },
      model: "openai/gpt-5.4-mini",
    };
  return { name: "openai", opts: {}, model: "gpt-5.4-mini" };
}
const P = provider();
const client = new OpenAI(P.opts);
const MODEL = process.env.AI_MODEL || P.model;
export const AI_INFO = { provider: P.name, model: MODEL };

export async function analyzeDamage(imageBase64: string, mediaType: string, descripcion: string): Promise<Analysis> {
  const completion = await client.chat.completions.parse({
    model: MODEL,
    ...(MODEL.includes("gpt-5") ? { reasoning_effort: "low" as const } : {}),
    messages: [
      { role: "system", content: SYSTEM },
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: `data:${mediaType};base64,${imageBase64}` } },
          { type: "text", text: `Descripción del ciudadano: ${descripcion || "(sin descripción)"}` },
        ],
      },
    ],
    response_format: zodResponseFormat(AnalysisSchema, "analisis_dano"),
  });

  const msg = completion.choices[0]?.message;
  if (msg?.refusal) throw new Error("La IA no pudo analizar esta imagen.");
  if (!msg?.parsed) throw new Error("La IA no devolvió un análisis válido.");
  return msg.parsed;
}
