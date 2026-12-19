import fs from "node:fs";
import path from "node:path";

/**
 * USGS ShakeMap del sismo del 10-08-2026 (evento us6000tjl2), consultado en vivo
 * desde la API de USGS y guardado en disco como respaldo por si la red falla.
 */
const EVENT_ID = "us6000tjl2";
const DETAIL = `https://earthquake.usgs.gov/fdsnws/event/1/query?eventid=${EVENT_ID}&format=geojson`;
const CACHE = path.resolve("data/cache");

interface Grid {
  lonMin: number;
  latMax: number;
  dLon: number;
  dLat: number;
  nLon: number;
  nLat: number;
  mmi: Float32Array;
  pga: Float32Array;
  pgv: Float32Array;
  vs30: Float32Array;
}

export interface ShakeInfo {
  version: string;
  magnitud: number;
  profundidadKm: number;
  fuente: string;
  contornos: unknown; // GeoJSON de isosistas MMI
}

let info: ShakeInfo | null = null;
let grid: Grid | null = null;
let loading: Promise<void> | null = null;

async function fetchCached(url: string, file: string): Promise<string> {
  const p = path.join(CACHE, file);
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(60_000) });
    if (!r.ok) throw new Error(`USGS ${r.status}`);
    const text = await r.text();
    fs.mkdirSync(CACHE, { recursive: true });
    fs.writeFileSync(p, text);
    return text;
  } catch (err) {
    if (fs.existsSync(p)) {
      console.warn(`USGS no disponible (${err}); usando copia local ${file}`);
      return fs.readFileSync(p, "utf8");
    }
    throw err;
  }
}

function parseGrid(xml: string): Grid {
  const spec = xml.match(/<grid_specification[^>]*>/)![0];
  const num = (k: string) => parseFloat(spec.match(new RegExp(`${k}="([^"]+)"`))![1]);
  const fields = [...xml.matchAll(/<grid_field index="\d+" name="(\w+)"/g)].map((m) => m[1]);
  const idx = (n: string) => fields.indexOf(n);
  const nLon = num("nlon");
  const nLat = num("nlat");
  const g: Grid = {
    lonMin: num("lon_min"),
    latMax: num("lat_max"),
    dLon: (num("lon_max") - num("lon_min")) / (nLon - 1),
    dLat: (num("lat_max") - num("lat_min")) / (nLat - 1),
    nLon,
    nLat,
    mmi: new Float32Array(nLon * nLat),
    pga: new Float32Array(nLon * nLat),
    pgv: new Float32Array(nLon * nLat),
    vs30: new Float32Array(nLon * nLat),
  };
  const body = xml.slice(xml.indexOf("<grid_data>") + 11, xml.indexOf("</grid_data>"));
  for (const line of body.split("\n")) {
    const v = line.trim().split(/\s+/).map(Number);
    if (v.length < fields.length) continue;
    const col = Math.round((v[0] - g.lonMin) / g.dLon);
    const row = Math.round((g.latMax - v[1]) / g.dLat);
    const i = row * nLon + col;
    g.mmi[i] = v[idx("MMI")];
    g.pga[i] = v[idx("PGA")];
    g.pgv[i] = v[idx("PGV")];
    g.vs30[i] = v[idx("SVEL")];
  }
  return g;
}

async function load() {
  const detail = JSON.parse(await fetchCached(DETAIL, "event.json"));
  const sm = detail.properties.products.shakemap[0];
  const url = (k: string) => sm.contents[`download/${k}`].url as string;
  const contornos = JSON.parse(await fetchCached(url("cont_mmi.json"), "cont_mmi.json"));
  info = {
    version: sm.properties.version,
    magnitud: detail.properties.mag,
    profundidadKm: detail.geometry.coordinates[2],
    fuente: `USGS ShakeMap ${EVENT_ID} v${sm.properties.version}`,
    contornos,
  };
  grid = parseGrid(await fetchCached(url("grid.xml"), "grid.xml"));
  console.log(`ShakeMap cargado: ${info.fuente}`);
}

export function ensureShakeMap() {
  loading ??= load().catch((e) => {
    loading = null; // reintenta en la próxima solicitud
    console.error("No se pudo cargar el ShakeMap:", e);
  });
  return loading;
}

export async function getShakeInfo() {
  await ensureShakeMap();
  return info;
}

export async function shakeAt(lat: number, lng: number) {
  await ensureShakeMap();
  if (!grid) return null;
  const col = Math.round((lng - grid.lonMin) / grid.dLon);
  const row = Math.round((grid.latMax - lat) / grid.dLat);
  if (col < 0 || row < 0 || col >= grid.nLon || row >= grid.nLat) return null;
  const i = row * grid.nLon + col;
  return {
    mmi: Math.round(grid.mmi[i] * 10) / 10,
    pgaG: Math.round(grid.pga[i]) / 100,
    pgvCms: Math.round(grid.pgv[i]),
    vs30: Math.round(grid.vs30[i]),
  };
}
