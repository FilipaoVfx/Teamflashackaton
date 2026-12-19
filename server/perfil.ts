import { z } from "zod";
import { extraer } from "./ai.js";

/** Lo que la IA extrae de lo que la persona cuenta (texto libre o dictado por voz). */
export const PerfilIASchema = z.object({
  rol: z
    .enum(["tengo_lugar", "busco_lugar", "buscamos_juntos"])
    .describe("tengo_lugar: ofrece una habitación; busco_lugar: busca habitación; buscamos_juntos: quiere arrendar un lugar entre varios"),
  presupuestoMax: z.number().int().nullable().describe("Máximo que puede pagar al mes en pesos colombianos (COP); null si no lo dice"),
  precioCuarto: z.number().int().nullable().describe("Si ofrece habitación: cuánto cobra al mes en COP; si no, null"),
  zona: z.string().nullable().describe("Barrio o sector de Cartago que prefiere u ofrece; null si no lo dice"),
  mudanza: z.enum(["ya", "1_mes", "3_meses", "flexible"]),
  ocupacion: z.enum(["estudiante", "trabaja", "ambos", "otro"]),
  horario: z.enum(["madrugador", "nocturno", "variable"]),
  trabajaDesdeCasa: z.boolean(),
  ruido: z.number().int().min(1).max(5).describe("1 = necesita silencio total, 5 = música alta y ruido sin problema"),
  aseo: z.number().int().min(1).max(5).describe("1 = relajado con el desorden, 5 = muy ordenado y exigente con la limpieza"),
  visitas: z.number().int().min(1).max(5).describe("1 = casi nunca recibe visitas, 5 = visitas o fiestas frecuentes"),
  fuma: z.boolean(),
  aceptaFumador: z.boolean(),
  tieneMascota: z.boolean(),
  aceptaMascotas: z.boolean(),
  genero: z.enum(["mujer", "hombre", "otro"]).nullable(),
  prefiereGenero: z.enum(["mujer", "hombre", "indiferente"]),
  noNegociables: z.array(z.string()).describe("Cosas que NO tolera, frases cortas"),
  hobbies: z.array(z.string()).describe("Etiquetas cortas en minúscula, 1-2 palabras: fútbol, gimnasio, videojuegos…"),
  gustos: z.array(z.string()).describe("Música, comida, series, etc. Etiquetas cortas en minúscula"),
  valores: z.array(z.string()).describe("Lo que valora en la convivencia: respeto, puntualidad, honestidad, orden… minúscula"),
  resumen: z.string().describe("Una frase en tercera persona, cálida, máximo 20 palabras, que describa a la persona como roomie"),
  faltantes: z.array(z.string()).describe("Datos importantes que la persona no mencionó (ej. presupuesto, zona)"),
});
export type PerfilIA = z.infer<typeof PerfilIASchema>;

export interface Perfil extends PerfilIA {
  id: string;
  alias: string;
  contacto: string; // WhatsApp; nunca se expone sin doble aceptación
  texto: string;
  createdAt: string;
  demo: boolean;
  /** Foto de perfil subida por la persona (opcional); si no hay, la app muestra un avatar ilustrado. */
  foto?: string | null;
}

const SYSTEM = `Eres el asistente de Roomies Cartago (Valle del Cauca, Colombia). Una persona describe en lenguaje libre cómo vive y qué busca en un roomie.
Extrae su perfil de convivencia y de afinidad.
Reglas:
- No inventes. Si algo no se menciona usa valores neutros: ruido 3, aseo 3, visitas 3, horario "variable", mudanza "flexible", fuma false, aceptaFumador false, tieneMascota false, aceptaMascotas true, prefiereGenero "indiferente", genero null, trabajaDesdeCasa false, y agrega el dato a "faltantes" si es importante (presupuesto, zona, rol).
- Montos: "400 mil", "400k", "cuatrocientos" = 400000 COP. "Un millón" = 1000000.
- Etiquetas de hobbies, gustos y valores: cortas, en minúscula, sin tildes raras, en español.
- Si dice que trabaja de noche, es "nocturno". Si se levanta temprano, "madrugador".
- Infiera el género solo si la persona lo dice explícitamente o se describe en femenino/masculino ("estoy cansada" → mujer).`;

export function extraerPerfil(alias: string, texto: string) {
  return extraer(PerfilIASchema, "perfil_roomie", SYSTEM, `Alias: ${alias}\nLo que cuenta:\n${texto}`);
}

export type Modo = "hogar" | "roomie";
/** Modo Hogar: tiene el lugar y busca con quién compartirlo. Modo Roomie: busca lugar. */
export const modoDe = (p: Pick<Perfil, "rol">): Modo => (p.rol === "tengo_lugar" ? "hogar" : "roomie");
