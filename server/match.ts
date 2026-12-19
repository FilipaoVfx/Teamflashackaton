import type { Perfil } from "./perfil.js";

/**
 * Matching por reglas explícitas (explicable y sin depender de la IA):
 *  1. Filtros duros: si alguno falla, no hay pareja.
 *  2. Convivencia (0-100): lo que predice peleas → pesa 75 %.
 *  3. Afinidad (0-100): hobbies, gustos y valores → pesa 25 %; da tema de conversación.
 */

export interface Match {
  otro: Perfil;
  total: number;
  convivencia: number;
  afinidad: number;
  razones: string[];
  alertas: string[];
  coincidencias: string[];
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

export function filtroDuro(a: Perfil, b: Perfil): string | null {
  if (a.rol === "tengo_lugar" && b.rol === "tengo_lugar") return "Los dos ofrecen habitación";
  const generoOk = (x: Perfil, y: Perfil) => x.prefiereGenero === "indiferente" || x.prefiereGenero === y.genero;
  if (!generoOk(a, b) || !generoOk(b, a)) return "No coincide la preferencia de con quién vivir";
  if ((a.fuma && !b.aceptaFumador) || (b.fuma && !a.aceptaFumador)) return "Uno fuma y el otro no acepta humo";
  if ((a.tieneMascota && !b.aceptaMascotas) || (b.tieneMascota && !a.aceptaMascotas)) return "Hay mascota y la otra persona no las acepta";
  const precioCabe = (host: Perfil, inquilino: Perfil) =>
    host.rol !== "tengo_lugar" || !host.precioCuarto || !inquilino.presupuestoMax || inquilino.presupuestoMax >= host.precioCuarto * 0.9;
  if (!precioCabe(a, b) || !precioCabe(b, a)) return "El precio supera el presupuesto";
  return null;
}

const cercania = (x: number, y: number) => 1 - Math.abs(x - y) / 4; // escalas 1-5

const NOMBRE_HORARIO = { madrugador: "madrugan", nocturno: "son nocturnos", variable: "tienen horario variable" } as const;

/** Compatibilidad respetando los filtros duros (null si alguno falla). */
export function compatibilidad(a: Perfil, b: Perfil): Omit<Match, "otro"> | null {
  return filtroDuro(a, b) ? null : puntuar(a, b);
}

/** Puntaje de convivencia y afinidad, sin aplicar filtros duros. */
export function puntuar(a: Perfil, b: Perfil): Omit<Match, "otro"> {
  const razones: string[] = [];
  const alertas: string[] = [];
  let conv = 0;

  // Horario (25)
  if (a.horario === b.horario) {
    conv += 25;
    razones.push(`Ambos ${NOMBRE_HORARIO[a.horario]}`);
  } else if (a.horario === "variable" || b.horario === "variable") conv += 15;
  else {
    conv += 5;
    alertas.push("Uno madruga y el otro es nocturno: acordar horas de silencio");
  }

  // Aseo (20), ruido (15), visitas (15)
  const dims = [
    { k: "aseo" as const, w: 20, ok: "Mismo nivel de orden y aseo", mal: "Diferente exigencia de aseo: definir turnos desde el día 1" },
    { k: "ruido" as const, w: 15, ok: "Toleran el mismo nivel de ruido", mal: "Diferente tolerancia al ruido" },
    { k: "visitas" as const, w: 15, ok: "Coinciden en cuántas visitas reciben", mal: "Diferente frecuencia de visitas: acordar reglas" },
  ];
  for (const d of dims) {
    const c = cercania(a[d.k], b[d.k]);
    conv += d.w * c;
    if (Math.abs(a[d.k] - b[d.k]) <= 1) razones.push(d.ok);
    else if (Math.abs(a[d.k] - b[d.k]) >= 2) alertas.push(`${d.mal} (${a[d.k]} vs ${b[d.k]})`);
  }

  // Trabajo desde casa vs. ruido o visitas del otro (10)
  const choqueCasa = (x: Perfil, y: Perfil) => x.trabajaDesdeCasa && (y.ruido >= 4 || y.visitas >= 4);
  if (choqueCasa(a, b) || choqueCasa(b, a)) alertas.push("Alguien trabaja desde casa y el otro es ruidoso o recibe muchas visitas");
  else conv += 10;

  // Zona (10)
  if (a.zona && b.zona) {
    if (norm(a.zona).includes(norm(b.zona)) || norm(b.zona).includes(norm(a.zona))) {
      conv += 10;
      razones.push(`Misma zona: ${a.zona}`);
    } else conv += 3;
  } else conv += 6;

  // Mudanza (5)
  conv += a.mudanza === b.mudanza ? 5 : a.mudanza === "flexible" || b.mudanza === "flexible" ? 4 : 2;

  if (!a.fuma && !b.fuma) razones.push("Ninguno fuma");

  // Presupuestos muy distintos cuando buscan juntos
  if (a.presupuestoMax && b.presupuestoMax && a.rol !== "tengo_lugar" && b.rol !== "tengo_lugar") {
    const r = Math.min(a.presupuestoMax, b.presupuestoMax) / Math.max(a.presupuestoMax, b.presupuestoMax);
    if (r < 0.6) alertas.push("Presupuestos muy distintos: definir el reparto del arriendo por tamaño de habitación");
  }

  // Afinidad: similitud de conjuntos (hobbies + gustos 60 %, valores 40 %)
  const set = (xs: string[]) => new Set(xs.map(norm).filter(Boolean));
  const jacc = (x: Set<string>, y: Set<string>) => {
    if (!x.size || !y.size) return 0;
    let inter = 0;
    for (const v of x) if (y.has(v)) inter++;
    return inter / Math.min(x.size, y.size); // sobre el menor: premia coincidir en lo que el otro sí declaró
  };
  const gA = set([...a.hobbies, ...a.gustos]);
  const gB = set([...b.hobbies, ...b.gustos]);
  const vA = set(a.valores);
  const vB = set(b.valores);
  const afin = Math.round(100 * (0.6 * jacc(gA, gB) + 0.4 * jacc(vA, vB)));
  const coincidencias = [...new Set([...[...gA].filter((x) => gB.has(x)), ...[...vA].filter((x) => vB.has(x))])];

  const convivencia = Math.round(conv);
  return {
    total: Math.round(0.75 * convivencia + 0.25 * afin),
    convivencia,
    afinidad: afin,
    razones: razones.slice(0, 4),
    alertas,
    coincidencias,
  };
}

export function matchesDe(yo: Perfil, todos: Perfil[]): Match[] {
  return todos
    .filter((p) => p.id !== yo.id)
    .map((otro) => {
      const c = compatibilidad(yo, otro);
      return c ? { otro, ...c } : null;
    })
    .filter((m): m is Match => m !== null)
    .sort((x, y) => y.total - x.total);
}

/** Mejores parejas de todo el grupo (para el tablero en vivo). */
export function mejoresParejas(todos: Perfil[], n = 6) {
  const out: (Omit<Match, "otro"> & { a: Perfil; b: Perfil })[] = [];
  for (let i = 0; i < todos.length; i++)
    for (let j = i + 1; j < todos.length; j++) {
      const c = compatibilidad(todos[i], todos[j]);
      if (c) out.push({ a: todos[i], b: todos[j], ...c });
    }
  return out.sort((x, y) => y.total - x.total).slice(0, n);
}
