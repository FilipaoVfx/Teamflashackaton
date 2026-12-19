import { z } from "zod";
import { extraer, hayIA } from "./ai.js";
import type { Perfil } from "./perfil.js";
import { compatibilidad } from "./match.js";

/** Pacto de convivencia entre dos roomies: NO es un contrato de arrendamiento. */
export const PactoSchema = z.object({
  titulo: z.string(),
  reparto: z.object({
    arriendo: z.string().describe("Cómo se divide el arriendo, con montos si se conocen"),
    servicios: z.string().describe("Agua, luz, gas, internet: cómo y cuándo se pagan"),
    mercado: z.string().describe("Compras comunes vs. personales"),
  }),
  reglas: z
    .array(z.object({ tema: z.string(), acuerdo: z.string() }))
    .describe("6 a 8 reglas concretas: aseo, ruido y horarios de silencio, visitas, cocina, mascotas/fumar, espacios comunes"),
  puntosSensibles: z.array(z.string()).describe("Los posibles conflictos detectados y cómo se resolverán"),
  revision: z.string().describe("Cuándo y cómo se revisa el pacto"),
  salida: z.string().describe("Aviso previo y condiciones si alguien se va"),
});
export type Pacto = z.infer<typeof PactoSchema>;

const SYSTEM = `Redactas pactos de convivencia entre roomies en Cartago, Colombia. Español claro, concreto y amable, sin jerga legal.
- Basa cada regla en los perfiles dados y en las alertas detectadas: los puntos sensibles deben tener un acuerdo explícito.
- Montos en pesos colombianos con formato $400.000. Si no hay montos, propone reparto por porcentaje (por tamaño de habitación si aplica).
- No es un contrato de arrendamiento: no menciones cánones legales ni cláusulas penales.`;

const resumenPerfil = (p: Perfil) =>
  JSON.stringify({
    alias: p.alias,
    rol: p.rol,
    presupuestoMax: p.presupuestoMax,
    precioCuarto: p.precioCuarto,
    horario: p.horario,
    trabajaDesdeCasa: p.trabajaDesdeCasa,
    ruido: p.ruido,
    aseo: p.aseo,
    visitas: p.visitas,
    fuma: p.fuma,
    mascota: p.tieneMascota,
    noNegociables: p.noNegociables,
    valores: p.valores,
  });

export async function generarPacto(a: Perfil, b: Perfil): Promise<Pacto & { generadoPor: "ia" | "plantilla" }> {
  const c = compatibilidad(a, b);
  if (hayIA()) {
    try {
      const p = await extraer(
        PactoSchema,
        "pacto_convivencia",
        SYSTEM,
        `Roomie A: ${resumenPerfil(a)}\nRoomie B: ${resumenPerfil(b)}\nAlertas detectadas: ${JSON.stringify(c?.alertas ?? [])}`,
      );
      return { ...p, generadoPor: "ia" };
    } catch (e) {
      console.error("Pacto con IA falló, uso plantilla:", e);
    }
  }
  return { ...plantilla(a, b, c?.alertas ?? []), generadoPor: "plantilla" };
}

/** Respaldo sin IA: la demo nunca se queda sin pacto. */
function plantilla(a: Perfil, b: Perfil, alertas: string[]): Pacto {
  const host = a.rol === "tengo_lugar" ? a : b.rol === "tengo_lugar" ? b : null;
  const fmt = (n: number) => `$${n.toLocaleString("es-CO")}`;
  return {
    titulo: `Pacto de convivencia: ${a.alias} y ${b.alias}`,
    reparto: {
      arriendo: host?.precioCuarto ? `Habitación a ${fmt(host.precioCuarto)} mensuales, pagados los primeros 5 días del mes.` : "50/50, o proporcional al tamaño de cada habitación.",
      servicios: "Se dividen en partes iguales y se pagan dentro de los 3 días siguientes a la llegada del recibo.",
      mercado: "Lo básico de aseo y cocina se compra en común; la comida es de cada quien salvo acuerdo.",
    },
    reglas: [
      { tema: "Aseo", acuerdo: "Turnos semanales para cocina, baño y zonas comunes." },
      { tema: "Silencio", acuerdo: "De 10:00 p. m. a 6:00 a. m. entre semana." },
      { tema: "Visitas", acuerdo: "Avisar con anticipación; visitas que duermen, máximo 2 noches por semana." },
      { tema: "Cocina", acuerdo: "Se lava lo que se usa el mismo día." },
      { tema: "Espacios", acuerdo: "La habitación de cada uno es privada; no se entra sin permiso." },
      { tema: "Comunicación", acuerdo: "Los problemas se hablan de frente en la revisión, no por indirectas." },
    ],
    puntosSensibles: alertas.length ? alertas.map((x) => `${x}: se acuerda en la primera semana.`) : ["Sin conflictos fuertes detectados."],
    revision: "Al primer mes y luego cada 3 meses.",
    salida: "Aviso con 30 días de anticipación y entrega del espacio limpio.",
  };
}
