import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { extraer, extraerDeImagen } from "./ai.js";
import { DATA_DIR, UPLOADS_DIR } from "./paths.js";

/** Un lugar publicado por alguien en Modo Hogar (tiene el sitio y busca con quién compartirlo). */
export const LugarIASchema = z.object({
  titulo: z.string().describe("Título atractivo y honesto, máximo 8 palabras, ej. 'Cuarto con baño propio cerca a Cotecnova'"),
  tipo: z.enum(["habitacion", "habitacion_bano_propio", "apartamento_compartido", "casa_compartida"]),
  precio: z.number().int().nullable().describe("Precio mensual por la habitación o la parte que se comparte, en COP"),
  serviciosIncluidos: z.boolean().nullable(),
  zona: z.string().nullable().describe("Barrio o sector de Cartago"),
  condiciones: z.array(z.string()).describe("Lo que ofrece el lugar en etiquetas cortas: amoblado, wifi, aire acondicionado, ventilador, baño propio, lavadora, parqueadero, patio, terraza…"),
  reglas: z.array(z.string()).describe("Reglas de la casa en frases cortas: no fumar adentro, mascotas sí, visitas avisando…"),
  aporta: z.array(z.string()).describe("Lo que aporta la persona que ya vive ahí: muebles, electrodomésticos, internet, buena onda, cocina los domingos…"),
  descripcion: z.string().describe("2 frases cálidas que describan el lugar y el ambiente"),
});
export type LugarIA = z.infer<typeof LugarIASchema>;

export interface Lugar extends LugarIA {
  id: string;
  perfilId: string;
  fotos: string[]; // rutas servidas (/uploads/... o /demo-lugares/...)
  createdAt: string;
  demo: boolean;
}

const SYSTEM = `Eres el asistente de Roomies Cartago. Alguien en Modo Hogar publica el lugar que quiere compartir en Cartago (Valle del Cauca, Colombia).
Con su descripción (y las fotos si las hay) arma el anuncio. No inventes: si algo no se ve ni se dice, no lo incluyas o usa null.
Montos en COP como enteros ("450 mil" = 450000).`;

export async function extraerLugar(texto: string, fotoDataUrl: string | null): Promise<LugarIA> {
  const user = `Descripción de la persona:\n${texto}`;
  return fotoDataUrl ? extraerDeImagen(LugarIASchema, "lugar", SYSTEM, fotoDataUrl, user) : extraer(LugarIASchema, "lugar", SYSTEM, user);
}

// ---------- Almacenamiento ----------
const DIR = DATA_DIR;
const F = path.join(DIR, "lugares.json");
export const UPLOADS = UPLOADS_DIR;

const SEMILLA: Lugar[] = [
  {
    id: "lugar-1", perfilId: "demo-1", demo: true, createdAt: "2026-12-10T12:00:00Z",
    fotos: ["/demo-lugares/centro-cuarto.jpg", "/demo-lugares/centro-sala.jpg"],
    titulo: "Cuarto luminoso en el Centro, con gata", tipo: "habitacion", precio: 450000, serviciosIncluidos: true, zona: "Centro",
    condiciones: ["amoblado", "wifi 300 Mb", "ventilador", "lavadora", "cerca a Cotecnova"],
    reglas: ["no fumar", "silencio después de las 10 p. m.", "visitas avisando"],
    aporta: ["sala y cocina equipadas", "internet", "plantas y orden"],
    descripcion: "Casa tranquila a tres cuadras de Cotecnova. Vivo con mi gata y trabajo desde casa, así que valoro el silencio entre semana.",
  },
  {
    id: "lugar-2", perfilId: "demo-6", demo: true, createdAt: "2026-12-12T12:00:00Z",
    fotos: ["/demo-lugares/santa-ana-cuarto.jpg", "/demo-lugares/santa-ana-cocina.jpg"],
    titulo: "Habitación con baño propio y aire en Santa Ana", tipo: "habitacion_bano_propio", precio: 380000, serviciosIncluidos: false, zona: "Santa Ana",
    condiciones: ["baño propio", "aire acondicionado", "cocina", "parqueadero de bici"],
    reglas: ["mascotas sí", "no fiestas entre semana", "servicios por partes iguales"],
    aporta: ["perro tranquilo", "herramientas", "cocina los domingos"],
    descripcion: "Casa de un piso con patio grande. Madrugo para trabajar; busco a alguien cumplido con los pagos y que quiera a los perros.",
  },
  {
    id: "lugar-3", perfilId: "demo-9", demo: true, createdAt: "2026-12-14T12:00:00Z",
    fotos: ["/demo-lugares/prado-apto.jpg", "/demo-lugares/prado-sala.jpg"],
    titulo: "Apartamento para compartir entre dos en El Prado", tipo: "apartamento_compartido", precio: 400000, serviciosIncluidos: false, zona: "El Prado",
    condiciones: ["2 habitaciones", "balcón", "cocina integral", "wifi"],
    reglas: ["fumar solo en el balcón", "visitas los fines de semana"],
    aporta: ["nevera y estufa", "PlayStation", "buena onda"],
    descripcion: "Apartamento recién arrendado; me falta con quién dividir el canon. Ambiente relajado de estudiantes.",
  },
  {
    id: "lugar-4", perfilId: "demo-10", demo: true, createdAt: "2026-12-16T12:00:00Z",
    fotos: ["/demo-lugares/rosario-cuarto.jpg", "/demo-lugares/rosario-cuarto-2.jpg"],
    titulo: "Cuarto para estudiar cerca a la sede de Univalle", tipo: "habitacion", precio: 350000, serviciosIncluidos: true, zona: "El Rosario",
    condiciones: ["escritorio", "ventilador", "luz natural", "servicios incluidos"],
    reglas: ["no fumar", "turnos de aseo semanales"],
    aporta: ["libros y escritorio", "clases de inglés gratis", "silencio para estudiar"],
    descripcion: "Segundo piso fresco y tranquilo. Soy profe de inglés; el cuarto es ideal para estudiantes que buscan un sitio para concentrarse.",
  },
  {
    id: "lugar-5", perfilId: "demo-11", demo: true, createdAt: "2026-12-17T12:00:00Z",
    fotos: ["/demo-lugares/esperanza-cuarto.jpg", "/demo-lugares/esperanza-cocina.jpg"],
    titulo: "Habitación amplia con piso de madera en La Esperanza", tipo: "habitacion", precio: 420000, serviciosIncluidos: true, zona: "La Esperanza",
    condiciones: ["amoblado", "wifi", "ventilador", "cocina equipada", "servicios incluidos"],
    reglas: ["no fumar", "visitas hasta las 10 p. m.", "cada quien lava lo suyo"],
    aporta: ["cocina equipada", "nevera grande", "café todas las mañanas"],
    descripcion: "Casa de dos pisos en un barrio tranquilo. Trabajo turnos de noche en el hospital, así que de día la casa es silenciosa.",
  },
  {
    id: "lugar-6", perfilId: "demo-12", demo: true, createdAt: "2026-12-17T15:00:00Z",
    fotos: ["/demo-lugares/zaragoza-cuarto.jpg", "/demo-lugares/zaragoza-cocina.jpg"],
    titulo: "Cuarto juvenil amoblado en Zaragoza", tipo: "habitacion", precio: 300000, serviciosIncluidos: true, zona: "Zaragoza",
    condiciones: ["amoblado", "escritorio", "wifi", "lavadora", "servicios incluidos"],
    reglas: ["mascotas pequeñas sí", "no fiestas", "turnos de aseo"],
    aporta: ["almuerzo casero opcional", "lavadora", "ambiente familiar"],
    descripcion: "Vivo con mi hijo universitario y nos sobra un cuarto. Ideal para estudiantes que llegan de otros municipios.",
  },
  {
    id: "lugar-7", perfilId: "demo-13", demo: true, createdAt: "2026-12-18T10:00:00Z",
    fotos: ["/demo-lugares/guadalupe-cuarto.jpg", "/demo-lugares/guadalupe-comedor.jpg"],
    titulo: "Cuarto con vista y cocina abierta en Guadalupe", tipo: "habitacion_bano_propio", precio: 550000, serviciosIncluidos: false, zona: "Guadalupe",
    condiciones: ["baño propio", "aire acondicionado", "cocina abierta", "wifi 500 Mb", "parqueadero"],
    reglas: ["no fumar", "mascotas no", "servicios por consumo"],
    aporta: ["cocina con horno", "Netflix", "carro para mercado los sábados"],
    descripcion: "Apartamento moderno con mucha luz. Busco a alguien ordenado y responsable con los pagos.",
  },
  {
    id: "lugar-8", perfilId: "demo-14", demo: true, createdAt: "2026-12-18T16:00:00Z",
    fotos: ["/demo-lugares/galeria-cuarto.jpg", "/demo-lugares/galeria-cuarto-2.jpg"],
    titulo: "Habitación económica cerca a la Galería", tipo: "habitacion", precio: 250000, serviciosIncluidos: false, zona: "Centro (Galería)",
    condiciones: ["ventilador", "closet", "cerca al transporte"],
    reglas: ["fumar solo afuera", "visitas avisando"],
    aporta: ["bicicleta para préstamo", "herramientas"],
    descripcion: "Casa sencilla a una cuadra de la Galería. Lo más barato del sector, ideal si trabajas temprano en el centro.",
  },
  {
    id: "lugar-9", perfilId: "demo-17", demo: true, createdAt: "2026-12-18T19:00:00Z",
    fotos: ["/demo-lugares/sanjeronimo-cuarto.jpg", "/demo-lugares/sanjeronimo-cocina.jpg"],
    titulo: "Cuarto fresco con cocina de chef en San Jerónimo", tipo: "habitacion", precio: 480000, serviciosIncluidos: true, zona: "San Jerónimo",
    condiciones: ["amoblado", "cortinas blackout", "cocina equipada", "wifi", "servicios incluidos"],
    reglas: ["la cocina se deja limpia", "no fumar", "mascotas sí"],
    aporta: ["ollas y utensilios de chef", "almuerzo los lunes", "nevera grande"],
    descripcion: "Casa amplia y fresca. Trabajo de noche en un restaurante, así que de día hay silencio y los lunes cocino para la casa.",
  },
  {
    id: "lugar-10", perfilId: "demo-18", demo: true, createdAt: "2026-12-19T08:00:00Z",
    fotos: ["/demo-lugares/bolivar-cuarto.jpg", "/demo-lugares/centro-sala.jpg"],
    titulo: "Casa pequeña con patio para compartir entre mujeres", tipo: "casa_compartida", precio: 330000, serviciosIncluidos: false, zona: "Bolívar",
    condiciones: ["patio", "plantas", "ventilador", "lavadora", "cerca a la Galería"],
    reglas: ["solo mujeres", "mascotas sí", "visitas hasta las 10 p. m."],
    aporta: ["perrita muy tranquila", "lavadora", "plantas"],
    descripcion: "Casa pequeña con patio y muchas plantas. Busco compañera para dividir gastos y cuidarnos entre las dos.",
  },
  {
    id: "lugar-11", perfilId: "demo-19", demo: true, createdAt: "2026-12-19T09:30:00Z",
    fotos: ["/demo-lugares/alameda-sala.jpg", "/demo-lugares/guadalupe-cuarto.jpg"],
    titulo: "Apartamento amplio con wifi rápido en Alameda", tipo: "apartamento_compartido", precio: 450000, serviciosIncluidos: false, zona: "Alameda",
    condiciones: ["wifi 500 Mb", "aire acondicionado", "sala amplia", "escritorio", "parqueadero"],
    reglas: ["silencio de 8 a. m. a 5 p. m.", "no fumar", "mascotas sí"],
    aporta: ["sala amoblada", "impresora", "café de especialidad"],
    descripcion: "Trabajo desde casa y busco a alguien que también valore la calma de día. Ideal para quien estudia o trabaja remoto.",
  },
  {
    id: "lugar-12", perfilId: "demo-20", demo: true, createdAt: "2026-12-19T10:00:00Z",
    fotos: ["/demo-lugares/rosario-cuarto-2.jpg", "/demo-lugares/esperanza-cocina.jpg"],
    titulo: "Cuarto silencioso con baño propio en San Jerónimo", tipo: "habitacion_bano_propio", precio: 380000, serviciosIncluidos: true, zona: "San Jerónimo",
    condiciones: ["baño propio", "ventilador", "closet", "servicios incluidos", "wifi"],
    reglas: ["no mascotas", "no fumar", "visitas avisando"],
    aporta: ["casa impecable", "silencio para descansar", "estudio compartido"],
    descripcion: "Casa muy limpia y silenciosa. Madrugo para el laboratorio; busco a alguien ordenado y tranquilo.",
  },
];

let lugares: Lugar[] = (() => {
  try {
    return JSON.parse(fs.readFileSync(F, "utf8")) as Lugar[];
  } catch {
    return process.env.SEED_DEMO === "false" ? [] : SEMILLA;
  }
})();
const guardar = () => {
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(F, JSON.stringify(lugares, null, 1));
};

export const listarLugares = () => lugares;
export const lugarDe = (perfilId: string) => lugares.find((l) => l.perfilId === perfilId);

/** Guarda fotos (data URL) en disco y devuelve sus rutas públicas. */
export function guardarFotos(fotos: string[]): string[] {
  fs.mkdirSync(UPLOADS, { recursive: true });
  return fotos.slice(0, 4).flatMap((f) => {
    const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(f);
    if (!m) return [];
    const nombre = `${randomUUID()}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
    fs.writeFileSync(path.join(UPLOADS, nombre), Buffer.from(m[2], "base64"));
    return [`/uploads/${nombre}`];
  });
}

export function publicarLugar(perfilId: string, ia: LugarIA, fotos: string[]): Lugar {
  lugares = lugares.filter((l) => l.perfilId !== perfilId); // un lugar por persona
  const l: Lugar = { ...ia, id: randomUUID(), perfilId, fotos, createdAt: new Date().toISOString(), demo: false };
  lugares.push(l);
  guardar();
  return l;
}

export function reiniciarLugares(conDemo: boolean) {
  lugares = conDemo ? [...SEMILLA] : [];
  guardar();
}
