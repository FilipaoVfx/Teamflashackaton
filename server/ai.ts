import OpenAI from "openai";
import type { z } from "zod";
import { zodResponseFormat } from "openai/helpers/zod";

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
        defaultHeaders: { "X-Title": "Roomies Cartago" },
      },
      model: "openai/gpt-5.4-mini",
    };
  return { name: "openai", opts: { apiKey: process.env.OPENAI_API_KEY || "sin-clave" }, model: "gpt-5.4-mini" };
}

const P = provider();
let cliente: OpenAI | null = null;
/** Se crea al primer uso: sin ninguna clave el servidor arranca igual (hayIA() es false). */
function ia() {
  return (cliente ??= new OpenAI({ ...P.opts, timeout: 30_000, maxRetries: 1 }));
}
const MODEL = process.env.AI_MODEL || P.model;
export const AI_INFO = { provider: P.name, model: MODEL };
export const hayIA = () => Boolean(process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY);

/** Igual que `extraer`, pero con una imagen (data URL) como entrada. */
export async function extraerDeImagen<T extends z.ZodType>(schema: T, nombre: string, system: string, imagenDataUrl: string, texto: string): Promise<z.infer<T>> {
  const completion = await ia().chat.completions.parse({
    model: MODEL,
    ...(MODEL.includes("gpt-5") ? { reasoning_effort: "low" as const } : {}),
    messages: [
      { role: "system", content: system },
      {
        role: "user",
        content: [
          { type: "image_url", image_url: { url: imagenDataUrl } },
          { type: "text", text: texto },
        ],
      },
    ],
    response_format: zodResponseFormat(schema, nombre),
  });
  const msg = completion.choices[0]?.message;
  if (msg?.refusal) throw new Error("La IA no pudo leer la imagen.");
  if (!msg?.parsed) throw new Error("La IA no devolvió un resultado válido.");
  return msg.parsed as z.infer<T>;
}

/** Llama al modelo y devuelve la salida validada contra el esquema Zod. */
export async function extraer<T extends z.ZodType>(schema: T, nombre: string, system: string, user: string): Promise<z.infer<T>> {
  const completion = await ia().chat.completions.parse({
    model: MODEL,
    ...(MODEL.includes("gpt-5") ? { reasoning_effort: "low" as const } : {}),
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    response_format: zodResponseFormat(schema, nombre),
  });
  const msg = completion.choices[0]?.message;
  if (msg?.refusal) throw new Error("La IA no pudo procesar la solicitud.");
  if (!msg?.parsed) throw new Error("La IA no devolvió un resultado válido.");
  return msg.parsed as z.infer<T>;
}
