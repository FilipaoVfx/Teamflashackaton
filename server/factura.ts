import { z } from "zod";
import { extraerDeImagen } from "./ai.js";

/** Lo que la IA lee de la foto de un recibo de servicios o de una cuenta de cobro. */
export const FacturaSchema = z.object({
  esFactura: z.boolean().describe("false si la imagen no es un recibo, factura o cuenta de cobro"),
  tipo: z.enum(["energia", "agua", "gas", "internet", "arriendo", "administracion", "mercado", "otro"]),
  empresa: z.string().nullable(),
  monto: z.number().int().describe("Total a pagar en COP (sin decimales)"),
  fechaLimite: z.string().nullable().describe("Fecha límite de pago en formato AAAA-MM-DD; null si no aparece"),
  periodo: z.string().nullable().describe("Periodo facturado, ej. 'noviembre 2026'"),
  consumo: z.number().nullable().describe("Consumo del periodo (kWh para energía, m3 para agua/gas)"),
  consumoPromedio: z.number().nullable().describe("Consumo promedio histórico que muestre la factura (ej. promedio de los últimos 6 meses)"),
  unidad: z.enum(["kWh", "m3"]).nullable(),
  valorUnitario: z.number().nullable().describe("Valor por kWh o m3 en COP, si aparece"),
  estrato: z.number().int().nullable(),
  recargoCobrado: z.number().nullable().describe("Si la factura ya muestra un recargo o penalización por consumo, su valor en COP"),
});
export type Factura = z.infer<typeof FacturaSchema>;

const SYSTEM = `Lees recibos de servicios públicos y cuentas de cobro de un hogar compartido en Cartago (Valle del Cauca, Colombia).
Extrae los datos exactamente como aparecen. No inventes valores: usa null si no están.
Montos en pesos colombianos como enteros: "$ 186.450" = 186450.
Fechas en formato AAAA-MM-DD.`;

export function leerFactura(fotoDataUrl: string) {
  return extraerDeImagen(FacturaSchema, "factura", SYSTEM, fotoDataUrl, "Extrae los datos de este recibo.");
}

/**
 * Recargo de energía en Cartago (programa transitorio de la CREG por El Niño, desde oct. 2026,
 * según Ciudad Región, 5-oct-2026): los kWh por encima del 110 % del promedio histórico
 * se cobran con factor 1,30 (estratos 1-3) o 1,50 (estratos 4-6). Exentos: damnificados en el RUD.
 * Cálculo ESTIMADO: se muestra como tal.
 */
export function estimarRecargo(f: Factura) {
  if (f.tipo !== "energia" || !f.consumo || !f.consumoPromedio) return null;
  const limite = f.consumoPromedio * 1.1;
  const excedente = Math.max(0, f.consumo - limite);
  const factor = f.estrato && f.estrato >= 4 ? 1.5 : 1.3;
  const valorKwh = f.valorUnitario ?? f.monto / f.consumo;
  const recargo = Math.round(excedente * valorKwh * (factor - 1));
  return {
    limite: Math.round(limite),
    excedente: Math.round(excedente),
    factor,
    valorKwh: Math.round(valorKwh),
    recargo: f.recargoCobrado ?? recargo,
    yaCobrado: f.recargoCobrado != null,
    pctSobrePromedio: Math.round((f.consumo / f.consumoPromedio) * 100),
  };
}
