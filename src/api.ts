import type { Perfil } from "../server/perfil";
import type { Match } from "../server/match";
import type { Pacto } from "../server/pacto";
import type { Lugar } from "../server/lugar";

export type PerfilPublico = Omit<Perfil, "contacto" | "texto"> & { modo: "hogar" | "roomie"; historial: { pagos: number; aTiempo: number; hogares: number } };
export type { Lugar };
export interface FeedItem extends Omit<Match, "otro"> {
  persona: PerfilPublico;
  lugar: Lugar | null;
  /** Motivo por el que no pasa tus filtros (null si encaja). */
  bloqueo: string | null;
  /** Presupuesto − precio: positivo si sobra, negativo si falta. */
  diferencia: number | null;
  miLike: boolean | null;
  mutuo: boolean;
}
export const MUDANZA = { ya: "Disponible ya", "1_mes": "En 1 mes", "3_meses": "En 3 meses", flexible: "Fecha flexible" } as const;
export function haceDias(iso: string) {
  const d = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 86400000));
  return d === 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`;
}
export const PERFIL_KEY = "roomies-perfil-id";
export type MatchPublico = Omit<Match, "otro"> & {
  otro: PerfilPublico;
  miLike: boolean | null;
  mutuo: boolean;
  contacto: string | null;
};
export type PactoGenerado = Pacto & { generadoPor: "ia" | "plantilla" };
export interface Pareja extends Omit<Match, "otro"> {
  a: PerfilPublico;
  b: PerfilPublico;
}

export async function api<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) throw Object.assign(new Error(j.error ?? "Error"), { status: r.status });
  return j as T;
}

export const ROL = { tengo_lugar: "Ofrece habitación", busco_lugar: "Busca habitación", buscamos_juntos: "Arrendar entre varios" } as const;
export const HORARIO = { madrugador: "Madrugador", nocturno: "Nocturno", variable: "Horario variable" } as const;
export const pesos = (n: number | null) => (n ? `$${n.toLocaleString("es-CO")}` : "—");
