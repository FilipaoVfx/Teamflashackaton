import fs from "node:fs";
import path from "node:path";
import type { Perfil } from "./perfil.js";
import { SEMILLAS } from "./seed.js";
import { reiniciarLugares } from "./lugar.js";
import { DATA_DIR } from "./paths.js";

/** Almacenamiento en JSON local: suficiente para el prototipo de la hackathon. */
const DIR = DATA_DIR;
const F_PERFILES = path.join(DIR, "perfiles.json");
const F_LIKES = path.join(DIR, "likes.json");

function leer<T>(f: string, def: T): T {
  try {
    return JSON.parse(fs.readFileSync(f, "utf8"));
  } catch {
    return def;
  }
}
function guardar(f: string, v: unknown) {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(f, JSON.stringify(v, null, 1));
}

let perfiles: Perfil[] = leer(F_PERFILES, null as Perfil[] | null) ?? (process.env.SEED_DEMO === "false" ? [] : SEMILLAS);
/** likes[de][a] = true (me interesa) | false (paso) */
let likes: Record<string, Record<string, boolean>> = leer(F_LIKES, {});

export const listarPerfiles = () => perfiles;
export const obtenerPerfil = (id: string) => perfiles.find((p) => p.id === id);

export function agregarPerfil(p: Perfil) {
  perfiles.push(p);
  guardar(F_PERFILES, perfiles);
}

export function registrarLike(de: string, a: string, valor: boolean) {
  (likes[de] ??= {})[a] = valor;
  // Los perfiles DEMO aceptan de vuelta para poder mostrar la doble aceptación en la demo.
  if (valor && obtenerPerfil(a)?.demo) (likes[a] ??= {})[de] = true;
  guardar(F_LIKES, likes);
}

export const like = (de: string, a: string) => likes[de]?.[a];
export const esMutuo = (a: string, b: string) => likes[a]?.[b] === true && likes[b]?.[a] === true;
export const totalMutuos = () => {
  let n = 0;
  for (const a of Object.keys(likes)) for (const b of Object.keys(likes[a])) if (a < b && esMutuo(a, b)) n++;
  return n;
};

export function reiniciar(conDemo: boolean) {
  perfiles = conDemo ? [...SEMILLAS] : [];
  likes = {};
  reiniciarLugares(conDemo);
  guardar(F_PERFILES, perfiles);
  guardar(F_LIKES, likes);
}
