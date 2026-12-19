// Genera fotos FICTICIAS de lugares DEMO con el modelo de imágenes de Gemini.
// Uso: node --env-file=.env scripts/generar-fotos-demo.mjs
import fs from "node:fs";

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.IMAGE_MODEL || "gemini-3.1-flash-image";
const base =
  "Fotografía realista tomada con celular, luz natural de día, de una vivienda sencilla de clase media en Cartago, Valle del Cauca, Colombia (clima cálido, piso de baldosa, paredes claras). Sin personas, sin texto, sin logos. Encuadre horizontal.";
const fotos = {
  "centro-cuarto": "Habitación amplia con cama doble tendida, ventilador de techo, escritorio de madera junto a una ventana con reja blanca, closet empotrado.",
  "centro-sala": "Sala-comedor pequeña y ordenada con sofá gris, plantas, mesa de comedor de cuatro puestos y una gata durmiendo en una silla.",
  "santa-ana-cuarto": "Habitación con baño propio visible por la puerta abierta, cama sencilla, aire acondicionado de pared tipo minisplit, mesa de noche.",
  "santa-ana-patio": "Patio interior con lavadero de cemento, cuerdas de ropa, materas con plantas y una bicicleta recostada en la pared.",
  "prado-apto": "Apartamento de dos habitaciones vacío para arrendar entre dos, sala con ventanal y balcón con vista a casas de techos de teja.",
  "prado-cocina": "Cocina integral pequeña y limpia con estufa de cuatro puestos, nevera blanca y mesón de granito.",
  "rosario-cuarto": "Habitación juvenil con cama sencilla, estantería con libros, escritorio con lámpara, ventilador de pie y cortinas claras.",
  "rosario-terraza": "Terraza en segundo piso con hamaca, sillas plásticas y vista al atardecer sobre una ciudad pequeña colombiana.",
};

for (const [nombre, desc] of Object.entries(fotos)) {
  const out = `public/demo-lugares/${nombre}.jpg`;
  if (fs.existsSync(out)) { console.log("ya existe", out); continue; }
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({ contents: [{ parts: [{ text: `${base} ${desc}` }] }], generationConfig: { responseModalities: ["IMAGE"] } }),
  });
  const j = await r.json();
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) { console.log("FALLÓ", nombre, r.status, JSON.stringify(j).slice(0, 300)); continue; }
  fs.writeFileSync(out, Buffer.from(part.inlineData.data, "base64"));
  console.log("ok", out, part.inlineData.mimeType);
}
