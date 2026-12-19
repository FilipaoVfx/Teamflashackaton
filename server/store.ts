import fs from "node:fs";
import path from "node:path";
import type { Analysis } from "./analyze.js";

export interface Report {
  id: string;
  createdAt: string;
  lat: number;
  lng: number;
  ubicacionAproximada: boolean;
  direccion: string;
  descripcion: string;
  foto: string; // data URL reducida
  analysis: Analysis;
}

/** Un predio agrupa reportes a menos de MERGE_M metros: varias fotos = más evidencia. */
export interface Predio {
  id: string;
  lat: number;
  lng: number;
  direccion: string;
  reportes: number;
  severidadMax: number;
  riesgoInmediato: boolean;
  vulnerables: boolean;
  confianza: number;
  prioridad: number;
  estado: "pendiente" | "verificar_urgente";
  ultimo: Report;
}

const FILE = path.resolve("data/reports.json");
const MERGE_M = 25;

let reports: Report[] = [];
try {
  reports = JSON.parse(fs.readFileSync(FILE, "utf8"));
} catch {
  reports = [];
}

function persist() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(reports));
}

export function addReport(r: Report) {
  reports.push(r);
  persist();
}

export function listReports() {
  return reports;
}

function distM(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function consolidate(): Predio[] {
  const groups: Report[][] = [];
  for (const r of reports) {
    const g = groups.find((g) => distM(g[0].lat, g[0].lng, r.lat, r.lng) < MERGE_M);
    if (g) g.push(r);
    else groups.push([r]);
  }

  return groups
    .map((g) => {
      const sev = Math.max(...g.map((r) => r.analysis.severidad));
      const riesgo = g.some((r) => r.analysis.riesgo_inmediato);
      const vulnerables = g.some((r) => r.analysis.datos_censo.hay_adultos_mayores_ninos_o_discapacidad === true);
      // Confianza combinada: cada foto independiente reduce la incertidumbre.
      const conf = 1 - g.reduce((acc, r) => acc * (1 - r.analysis.confianza), 1);
      // Baseline por reglas con pesos explícitos (inspeccionable, no "probabilidad").
      const prioridad = Math.round(sev * 20 + (riesgo ? 15 : 0) + (vulnerables ? 10 : 0) + Math.min(g.length - 1, 3) * 3);
      const ultimo = g[g.length - 1];
      return {
        id: g[0].id,
        lat: g.reduce((a, r) => a + r.lat, 0) / g.length,
        lng: g.reduce((a, r) => a + r.lng, 0) / g.length,
        direccion: g.find((r) => r.direccion)?.direccion ?? "",
        reportes: g.length,
        severidadMax: sev,
        riesgoInmediato: riesgo,
        vulnerables,
        confianza: Math.round(conf * 100) / 100,
        prioridad,
        estado: riesgo || sev >= 3 ? "verificar_urgente" : "pendiente",
        ultimo,
      } satisfies Predio;
    })
    .sort((a, b) => b.prioridad - a.prioridad);
}
