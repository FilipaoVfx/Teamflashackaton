import type { Analysis } from "../server/analyze";
import type { Predio, Report } from "../server/store";

export type { Analysis, Predio, Report };

export const CARTAGO: [number, number] = [-75.9117, 4.7464]; // [lng, lat]

export const SEVERIDAD = [
  { label: "Sin daño visible", color: "#9ca3af" },
  { label: "Leve", color: "#84cc16" },
  { label: "Moderado", color: "#f59e0b" },
  { label: "Severo", color: "#ef4444" },
  { label: "Colapso / riesgo inminente", color: "#7f1d1d" },
] as const;

export const ELEMENTO: Record<Analysis["elemento"], string> = {
  muro_portante: "Muro portante",
  columna: "Columna",
  viga: "Viga",
  losa_entrepiso: "Losa / entrepiso",
  techo_cubierta: "Techo / cubierta",
  fachada_no_estructural: "Fachada (no estructural)",
  muro_divisorio: "Muro divisorio",
  otro: "Otro",
  no_aplica: "No aplica",
};
