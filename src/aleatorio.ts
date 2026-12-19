/** Datos de ejemplo para llenar formularios en la demo (sin nombres propios ni datos reales). */

const r = <T,>(xs: readonly T[]): T => xs[Math.floor(Math.random() * xs.length)];
const varios = <T,>(xs: readonly T[], n: number): T[] => [...xs].sort(() => Math.random() - 0.5).slice(0, n);
const miles = (min: number, max: number) => Math.round((min + Math.random() * (max - min)) / 10000) * 10000;
const fmt = (n: number) => `${n / 1000} mil`;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

const BARRIOS = ["el Centro", "Santa Ana", "El Prado", "Zaragoza", "Guadalupe", "La Esperanza", "El Rosario", "San Jerónimo", "Bolívar", "Alameda"];
const ALIAS = ["La madrugadora", "Café y libros", "El del turno de noche", "Gamer tranquilo", "Ciclista de la 4", "La de la gata", "Estudiante de Cotecnova", "Salsa los viernes", "Silencio por favor", "El cocinero", "Planta y yoga", "Rockero ordenado"];
const OCUPACION = ["Estudio enfermería en Cotecnova", "Estudio sistemas en Univalle", "Trabajo en un call center", "Soy mesero en un restaurante del centro", "Trabajo en una bodega de la zona franca", "Soy auxiliar contable y trabajo desde casa", "Estudio administración y hago domicilios"];
const HORARIO = ["me levanto a las 5 de la mañana", "soy nocturno, me acuesto tarde", "mi horario cambia cada semana", "llego a la casa como a las 7 de la noche"];
const ASEO = ["soy muy ordenado y no soporto los platos sucios", "soy relajado con el orden pero lavo lo que uso", "me gusta que la cocina quede limpia todos los días"];
const RUIDO = ["necesito silencio entre semana", "pongo música pero con audífonos", "no me molesta el ruido"];
const VISITAS = ["casi nunca recibo visitas", "recibo amigos los fines de semana", "a veces viene mi pareja"];
const MASCOTAS = ["tengo un gato tranquilo", "no tengo mascotas pero me encantan", "soy alérgico a los gatos", "tengo un perro pequeño"];
const FUMA = ["no fumo y no me gusta el humo", "no fumo pero no me molesta si fuman afuera", "fumo, pero solo en el balcón"];
const HOBBIES = ["el fútbol", "el yoga", "los videojuegos", "cocinar", "la salsa", "leer", "el ciclismo", "el anime", "la fotografía", "el gimnasio"];
const VALORES = ["el respeto", "la honestidad", "la puntualidad con los pagos", "la buena comunicación", "el orden"];

export function textoRoomie() {
  return `${r(OCUPACION)}, ${r(HORARIO)}. Busco cuarto por ${r(BARRIOS)}, puedo pagar hasta ${fmt(miles(280000, 550000))}. ${cap(r(ASEO))}, ${r(RUIDO)} y ${r(VISITAS)}. ${cap(r(MASCOTAS))}. ${cap(r(FUMA))}. Me gustan ${varios(HOBBIES, 2).join(" y ")}. Valoro ${varios(VALORES, 2).join(" y ")}.`;
}

export function textoHogarPersona() {
  return `${r(OCUPACION)} y ${r(HORARIO)}. ${cap(r(ASEO))} y ${r(RUIDO)}. ${cap(r(MASCOTAS))}. ${cap(r(FUMA))}. Me gustan ${varios(HOBBIES, 2).join(" y ")}. Busco a alguien que valore ${varios(VALORES, 2).join(" y ")}.`;
}

const CONDICIONES = ["baño propio", "aire acondicionado", "ventilador de techo", "closet grande", "escritorio", "wifi de 300 megas", "lavadora", "patio", "terraza", "parqueadero de moto"];
const APORTA = ["la nevera", "los muebles de la sala", "el internet", "la lavadora", "la estufa y las ollas", "un televisor en la sala"];
const REGLAS = ["no se fuma adentro", "mascotas pequeñas sí", "visitas avisando", "silencio después de las 10", "turnos de aseo semanales"];

export function textoLugar() {
  const precio = miles(250000, 550000);
  const incluidos = Math.random() > 0.5;
  return `Arriendo una habitación en ${r(BARRIOS)} por ${fmt(precio)}${incluidos ? " con servicios incluidos" : ", los servicios se dividen"}. El cuarto tiene ${varios(CONDICIONES, 3).join(", ")}. Reglas: ${varios(REGLAS, 2).join(" y ")}. Yo pongo ${varios(APORTA, 2).join(" y ")}.`;
}

export const aliasAleatorio = () => `${r(ALIAS)} ${Math.floor(Math.random() * 90 + 10)}`;

const FOTOS = ["centro-cuarto", "centro-sala", "santa-ana-cuarto", "prado-apto", "rosario-cuarto", "esperanza-cuarto", "esperanza-cocina", "guadalupe-cuarto", "guadalupe-comedor", "galeria-cuarto", "zaragoza-cocina"];

/** Dos fotos de ejemplo (de las DEMO con licencia libre) como data URL, para el formulario de Modo Hogar. */
export async function fotosEjemplo(n = 2): Promise<string[]> {
  return Promise.all(
    varios(FOTOS, n).map(async (f) => {
      const blob = await fetch(`/demo-lugares/${f}.jpg`).then((x) => x.blob());
      return new Promise<string>((ok) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result));
        fr.readAsDataURL(blob);
      });
    }),
  );
}

const GASTOS = [
  ["Mercado de aseo", 45000, 90000],
  ["Botellón de agua", 9000, 14000],
  ["Pipeta de gas", 70000, 95000],
  ["Papel higiénico y jabón", 20000, 40000],
  ["Mercado de la semana", 80000, 160000],
  ["Plomero (arreglo del baño)", 50000, 120000],
] as const;

export function gastoAleatorio() {
  const [concepto, a, b] = r(GASTOS);
  return { concepto, monto: String(miles(a, b) || a) };
}
