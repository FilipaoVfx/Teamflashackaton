import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { DATA_DIR } from "./paths.js";

/**
 * Libro del hogar. La app NO custodia ni mueve plata: registra quién pagó qué,
 * calcula saldos y propone las transferencias mínimas para quedar a paz y salvo.
 */

export interface Hogar {
  id: string;
  nombre: string;
  miembros: string[]; // ids de perfil
  /** Porcentaje del gasto que asume cada miembro (suma 100). */
  reparto: Record<string, number>;
  createdAt: string;
  demo: boolean;
}

export interface Gasto {
  id: string;
  hogarId: string;
  concepto: string;
  categoria: string;
  monto: number;
  pagadoPor: string;
  partes: Record<string, number>; // cuánto le corresponde a cada miembro
  fecha: string;
  fechaLimite: string | null;
  recargo?: { monto: number; loAsume: string | "todos"; excedente: number; pctSobrePromedio: number } | null;
}

export interface Pago {
  id: string;
  hogarId: string;
  de: string;
  a: string;
  monto: number;
  fecha: string;
  aTiempo: boolean;
}

const DIR = DATA_DIR;
const F = path.join(DIR, "hogares.json");
interface DB {
  hogares: Hogar[];
  gastos: Gasto[];
  pagos: Pago[];
}

const HOY = () => new Date().toISOString().slice(0, 10);
const diasDesdeHoy = (d: number) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

function semilla(): DB {
  const h = "hogar-demo";
  const m = ["demo-1", "demo-2"];
  const partes = (monto: number) => ({ [m[0]]: Math.round(monto / 2), [m[1]]: monto - Math.round(monto / 2) });
  return {
    hogares: [{ id: h, nombre: "Casa Centro (DEMO)", miembros: m, reparto: { [m[0]]: 50, [m[1]]: 50 }, createdAt: "2026-11-01T12:00:00Z", demo: true }],
    gastos: [
      { id: "g1", hogarId: h, concepto: "Arriendo diciembre", categoria: "arriendo", monto: 900000, pagadoPor: m[0], partes: partes(900000), fecha: diasDesdeHoy(-15), fechaLimite: diasDesdeHoy(-14) },
      { id: "g2", hogarId: h, concepto: "Internet", categoria: "internet", monto: 85000, pagadoPor: m[1], partes: partes(85000), fecha: diasDesdeHoy(-10), fechaLimite: diasDesdeHoy(-8) },
      { id: "g3", hogarId: h, concepto: "Mercado de aseo", categoria: "mercado", monto: 64000, pagadoPor: m[1], partes: partes(64000), fecha: diasDesdeHoy(-4), fechaLimite: null },
    ],
    pagos: [{ id: "p1", hogarId: h, de: m[1], a: m[0], monto: 450000, fecha: diasDesdeHoy(-14), aTiempo: true }],
  };
}

let db: DB = (() => {
  try {
    return JSON.parse(fs.readFileSync(F, "utf8")) as DB;
  } catch {
    return process.env.SEED_DEMO === "false" ? { hogares: [], gastos: [], pagos: [] } : semilla();
  }
})();
const guardar = () => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(F, JSON.stringify(db, null, 1));
};

export const obtenerHogar = (id: string) => db.hogares.find((h) => h.id === id);
export const hogaresDe = (perfilId: string) => db.hogares.filter((h) => h.miembros.includes(perfilId));

export function crearHogar(miembros: string[], nombre: string): Hogar {
  const existente = db.hogares.find((h) => h.miembros.length === miembros.length && miembros.every((m) => h.miembros.includes(m)));
  if (existente) return existente;
  const pct = Math.floor(100 / miembros.length);
  const reparto = Object.fromEntries(miembros.map((m, i) => [m, i === 0 ? 100 - pct * (miembros.length - 1) : pct]));
  const h: Hogar = { id: randomUUID(), nombre, miembros, reparto, createdAt: new Date().toISOString(), demo: false };
  db.hogares.push(h);
  guardar();
  return h;
}

/** Divide un monto según el reparto del hogar, sin perder pesos por redondeo. */
export function dividir(h: Hogar, monto: number): Record<string, number> {
  const out: Record<string, number> = {};
  let asignado = 0;
  h.miembros.forEach((m, i) => {
    const v = i === h.miembros.length - 1 ? monto - asignado : Math.round((monto * (h.reparto[m] ?? 0)) / 100);
    out[m] = v;
    asignado += v;
  });
  return out;
}

export function agregarGasto(h: Hogar, g: Omit<Gasto, "id" | "hogarId" | "partes" | "fecha">): Gasto {
  const recargo = g.recargo && g.recargo.monto > 0 ? g.recargo : null;
  const base = recargo && recargo.loAsume !== "todos" ? g.monto - recargo.monto : g.monto;
  const partes = dividir(h, base);
  if (recargo && recargo.loAsume !== "todos") partes[recargo.loAsume] = (partes[recargo.loAsume] ?? 0) + recargo.monto;
  const gasto: Gasto = { ...g, recargo, id: randomUUID(), hogarId: h.id, partes, fecha: HOY() };
  db.gastos.push(gasto);
  guardar();
  return gasto;
}

const SIN_LIMITE = "9999-12-31";

/**
 * ¿`de` tenía partes vencidas sin cubrir antes de este pago?
 * Se toman las partes de `de` en gastos que pagó otra persona, ordenadas por
 * fecha límite, y se aplican los pagos previos de `de` de la más vieja a la
 * más nueva. Un pago es "a tiempo" si al hacerlo no quedaba nada vencido.
 */
function teniaVencidos(h: Hogar, de: string, pagosPrevios: Pago[]): boolean {
  const cargos = db.gastos
    .filter((g) => g.hogarId === h.id && g.pagadoPor !== de && (g.partes[de] ?? 0) > 0)
    .sort((x, y) => (x.fechaLimite ?? SIN_LIMITE).localeCompare(y.fechaLimite ?? SIN_LIMITE) || x.fecha.localeCompare(y.fecha));
  let cubierto = pagosPrevios.reduce((s, p) => s + p.monto, 0);
  const hoy = HOY();
  for (const g of cargos) {
    const parte = g.partes[de] ?? 0;
    const aplicado = Math.min(parte, cubierto);
    cubierto -= aplicado;
    if (parte - aplicado > 0 && g.fechaLimite && g.fechaLimite < hoy) return true;
  }
  return false;
}

export function registrarPago(h: Hogar, de: string, a: string, monto: number): Pago {
  const previos = db.pagos.filter((p) => p.hogarId === h.id && p.de === de);
  const p: Pago = { id: randomUUID(), hogarId: h.id, de, a, monto, fecha: HOY(), aTiempo: !teniaVencidos(h, de, previos) };
  db.pagos.push(p);
  guardar();
  return p;
}

export function estadoHogar(h: Hogar) {
  const gastos = db.gastos.filter((g) => g.hogarId === h.id);
  const pagos = db.pagos.filter((p) => p.hogarId === h.id);
  // saldo > 0: le deben; saldo < 0: debe.
  const saldo: Record<string, number> = Object.fromEntries(h.miembros.map((m) => [m, 0]));
  for (const g of gastos) {
    saldo[g.pagadoPor] += g.monto;
    for (const [m, v] of Object.entries(g.partes)) saldo[m] -= v;
  }
  for (const p of pagos) {
    saldo[p.de] += p.monto;
    saldo[p.a] -= p.monto;
  }
  return { gastos: [...gastos].reverse(), pagos: [...pagos].reverse(), saldo, transferencias: transferenciasMinimas(saldo) };
}

/** Mínimo de transferencias para quedar a paz y salvo (voraz: mayor deudor → mayor acreedor). */
function transferenciasMinimas(saldo: Record<string, number>) {
  const deudores = Object.entries(saldo).filter(([, v]) => v < -1).map(([k, v]) => ({ k, v: -v })).sort((a, b) => b.v - a.v);
  const acreedores = Object.entries(saldo).filter(([, v]) => v > 1).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
  const out: { de: string; a: string; monto: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < deudores.length && j < acreedores.length) {
    const m = Math.min(deudores[i].v, acreedores[j].v);
    out.push({ de: deudores[i].k, a: acreedores[j].k, monto: Math.round(m) });
    deudores[i].v -= m;
    acreedores[j].v -= m;
    if (deudores[i].v < 1) i++;
    if (acreedores[j].v < 1) j++;
  }
  return out;
}

/** Historial de convivencia: cumplimiento de pagos entre roomies (se muestra en el perfil). */
export function historialDe(perfilId: string) {
  const mios = db.pagos.filter((p) => p.de === perfilId);
  return { pagos: mios.length, aTiempo: mios.filter((p) => p.aTiempo).length, hogares: hogaresDe(perfilId).length };
}
