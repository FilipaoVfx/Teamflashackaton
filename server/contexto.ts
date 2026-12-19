import fs from "node:fs";
import path from "node:path";
import { shakeAt } from "./shakemap.js";
import { GRUPOS, grupoDe } from "../shared/grupos.js";

/**
 * Contexto del sector para decidir QUÉ reconstruir en un predio:
 * qué servicios hay alrededor (Overture Maps), cuáles faltan y cuáles sobran.
 * Baseline por reglas, explicable: distancias máximas recomendadas y
 * cociente de localización (LQ) frente al promedio de la ciudad.
 */

type Place = [number, number, string, string]; // lon, lat, categoría Overture, nombre

const FILE = path.resolve("public/data/places-cartago.json");
const data = JSON.parse(fs.readFileSync(FILE, "utf8")) as { release: string; source: string; places: Place[] };
const places = data.places.map((p) => ({ lon: p[0], lat: p[1], cat: p[2], nombre: p[3], grupo: grupoDe(p[2]) }));

const total = places.length;
const totalPorGrupo = new Map<string, number>();
for (const p of places) totalPorGrupo.set(p.grupo, (totalPorGrupo.get(p.grupo) ?? 0) + 1);

const RADIO = 500;
const PANADERIA = /panader|bakery|pandebono|reposter/i;

function distM(aLat: number, aLng: number, bLat: number, bLng: number) {
  const x = ((bLng - aLng) * Math.PI) / 180 * Math.cos(((aLat + bLat) / 2) * (Math.PI / 180));
  const y = ((bLat - aLat) * Math.PI) / 180;
  return Math.sqrt(x * x + y * y) * 6371000;
}

export async function contexto(lat: number, lng: number) {
  const conDist = places.map((p) => ({ ...p, d: distM(lat, lng, p.lat, p.lon) }));
  const cerca = conDist.filter((p) => p.d <= RADIO);

  const grupos = GRUPOS.map((g) => {
    const delGrupo = conDist.filter((p) => p.grupo === g.key);
    const n = cerca.filter((p) => p.grupo === g.key).length;
    const masCercano = delGrupo.reduce<(typeof delGrupo)[number] | null>((a, b) => (!a || b.d < a.d ? b : a), null);
    // LQ: participación local del grupo / participación en toda la ciudad.
    const lq = cerca.length >= 5 ? n / cerca.length / ((totalPorGrupo.get(g.key) ?? 0) / total) : null;
    let estado: "deficit" | "saturado" | "ok" = "ok";
    if (g.maxM && (!masCercano || masCercano.d > g.maxM)) estado = "deficit";
    else if (lq !== null && lq >= 1.6 && n >= 4) estado = "saturado";
    return {
      key: g.key,
      label: g.label,
      esencial: g.esencial,
      n500: n,
      lq: lq === null ? null : Math.round(lq * 100) / 100,
      masCercanoM: masCercano ? Math.round(masCercano.d) : null,
      masCercano: masCercano?.nombre || null,
      maxM: g.maxM,
      estado,
    };
  });

  const panaderias = cerca.filter((p) => PANADERIA.test(p.nombre) || p.cat.includes("bakery")).length;

  const recomendaciones: string[] = [];
  for (const g of grupos.filter((g) => g.estado === "deficit").sort((a, b) => (b.masCercanoM ?? 1e9) - (a.masCercanoM ?? 1e9))) {
    recomendaciones.push(
      `Falta ${g.label.toLowerCase()}: lo más cercano está a ${g.masCercanoM ?? "más de 5.000"} m (recomendado ≤ ${g.maxM} m).`,
    );
  }
  for (const g of grupos.filter((g) => g.estado === "saturado")) {
    recomendaciones.push(`Hay sobreoferta de ${g.label.toLowerCase()}: ${g.n500} a 500 m (×${g.lq} el promedio de la ciudad). Reponerlo no es prioridad.`);
  }
  if (panaderias >= 3) recomendaciones.push(`Ya hay ${panaderias} panaderías a 500 m.`);
  if (recomendaciones.length === 0) recomendaciones.push("El sector tiene una oferta equilibrada de servicios básicos.");

  return {
    radioM: RADIO,
    lugares500: cerca.length,
    panaderias500: panaderias,
    grupos,
    recomendaciones,
    sismo: await shakeAt(lat, lng),
    fuentes: [`${data.source}, release ${data.release} (${total} lugares; cobertura parcial)`],
  };
}
