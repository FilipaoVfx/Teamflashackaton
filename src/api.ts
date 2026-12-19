import type { Perfil } from "../server/perfil";
import type { Match } from "../server/match";
import type { Pacto } from "../server/pacto";

export type PerfilPublico = Omit<Perfil, "contacto" | "texto"> & { historial: { pagos: number; aTiempo: number; hogares: number } };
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
  if (!r.ok) throw new Error(j.error ?? "Error");
  return j as T;
}

export const ROL = { tengo_lugar: "Ofrece habitación", busco_lugar: "Busca habitación", buscamos_juntos: "Arrendar entre varios" } as const;
export const HORARIO = { madrugador: "Madrugador", nocturno: "Nocturno", variable: "Horario variable" } as const;
export const pesos = (n: number | null) => (n ? `$${n.toLocaleString("es-CO")}` : "—");
