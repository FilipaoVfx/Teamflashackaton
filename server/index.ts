import express from "express";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";
import { AI_INFO, hayIA } from "./ai.js";
import { extraerPerfil, modoDe, type Modo, type Perfil } from "./perfil.js";
import { agregarPerfil, esMutuo, like, listarPerfiles, obtenerPerfil, registrarLike, reiniciar, totalMutuos } from "./store.js";
import { filtroDuro, matchesDe, mejoresParejas, puntuar } from "./match.js";
import { extraerLugar, guardarFotos, listarLugares, lugarDe, publicarLugar, UPLOADS } from "./lugar.js";
import { generarPacto } from "./pacto.js";
import { agregarGasto, crearHogar, dividir, estadoHogar, historialDe, hogaresDe, obtenerHogar, registrarPago } from "./hogar.js";
import { estimarRecargo, leerFactura } from "./factura.js";

const app = express();
app.use(express.json({ limit: "8mb" }));

/** Vista pública de un perfil: nunca incluye el contacto ni el texto original. */
const publico = ({ contacto: _c, texto: _t, ...p }: Perfil) => ({ ...p, modo: modoDe(p), historial: historialDe(p.id) });

app.use("/uploads", express.static(UPLOADS, { maxAge: "1d" }));

app.get("/api/health", (_req, res) => res.json({ ok: true, ia: hayIA(), ...AI_INFO }));

app.post("/api/perfiles", async (req, res) => {
  const alias = String(req.body?.alias ?? "").trim().slice(0, 40);
  const texto = String(req.body?.texto ?? "").trim().slice(0, 2000);
  const contacto = String(req.body?.contacto ?? "").replace(/[^\d+]/g, "").slice(0, 20);
  if (!alias || texto.length < 20) {
    res.status(400).json({ error: "Escribe tu alias y cuéntanos un poco más de ti (mínimo 20 caracteres)." });
    return;
  }
  const modo: Modo = req.body?.modo === "hogar" ? "hogar" : "roomie";
  const lugarTexto = String(req.body?.lugarTexto ?? "").trim().slice(0, 2000);
  const fotos: string[] = Array.isArray(req.body?.fotos) ? req.body.fotos.slice(0, 4) : [];
  if (modo === "hogar" && lugarTexto.length < 15 && fotos.length === 0) {
    res.status(400).json({ error: "Cuéntanos cómo es tu lugar o sube una foto." });
    return;
  }
  try {
    const [ia, lugarIA] = await Promise.all([
      extraerPerfil(alias, `${texto}
(Está en ${modo === "hogar" ? "Modo Hogar: ya tiene el lugar y busca con quién compartirlo" : "Modo Roomie: busca lugar"}.)`),
      modo === "hogar" ? extraerLugar(lugarTexto || "(ver foto)", fotos[0] ?? null) : Promise.resolve(null),
    ]);
    const perfil: Perfil = { ...ia, id: randomUUID(), alias, contacto, texto, createdAt: new Date().toISOString(), demo: false };
    if (modo === "hogar") {
      perfil.rol = "tengo_lugar";
      perfil.precioCuarto = lugarIA?.precio ?? perfil.precioCuarto;
    } else if (perfil.rol === "tengo_lugar") perfil.rol = "busco_lugar";
    const fotoPerfil = typeof req.body?.fotoPerfil === "string" ? guardarFotos([req.body.fotoPerfil])[0] : undefined;
    if (fotoPerfil) perfil.foto = fotoPerfil;
    agregarPerfil(perfil);
    if (lugarIA) publicarLugar(perfil.id, { ...lugarIA, zona: lugarIA.zona ?? perfil.zona }, guardarFotos(fotos));
    res.json(publico(perfil));
  } catch (err) {
    console.error(err);
    const status = err instanceof OpenAI.APIError ? (err.status === 429 ? 429 : 502) : 500;
    res.status(status).json({ error: status === 429 ? "La IA está ocupada, intenta en unos segundos." : "No pudimos analizar tu perfil, intenta de nuevo." });
  }
});

app.get("/api/perfiles/:id/matches", (req, res) => {
  const yo = obtenerPerfil(req.params.id);
  if (!yo) {
    res.status(404).json({ error: "Perfil no encontrado" });
    return;
  }
  res.json({
    yo: publico(yo),
    matches: matchesDe(yo, listarPerfiles()).map((m) => {
      const mutuo = esMutuo(yo.id, m.otro.id);
      return {
        ...m,
        otro: publico(m.otro),
        miLike: like(yo.id, m.otro.id) ?? null,
        mutuo,
        // El contacto solo aparece con doble aceptación.
        contacto: mutuo ? m.otro.contacto || null : null,
      };
    }),
  });
});

app.post("/api/likes", (req, res) => {
  const { de, a, valor } = req.body ?? {};
  if (!obtenerPerfil(de) || !obtenerPerfil(a) || typeof valor !== "boolean") {
    res.status(400).json({ error: "Datos inválidos" });
    return;
  }
  registrarLike(de, a, valor);
  res.json({ mutuo: esMutuo(de, a) });
});

app.post("/api/pacto", async (req, res) => {
  const a = obtenerPerfil(req.body?.a);
  const b = obtenerPerfil(req.body?.b);
  if (!a || !b) {
    res.status(400).json({ error: "Perfiles no encontrados" });
    return;
  }
  res.json(await generarPacto(a, b));
});

app.get("/api/tablero", (_req, res) => {
  const todos = listarPerfiles();
  res.json({
    total: todos.length,
    reales: todos.filter((p) => !p.demo).length,
    mutuos: totalMutuos(),
    recientes: todos.slice(-8).reverse().map(publico),
    parejas: mejoresParejas(todos, 6).map(({ a, b, ...m }) => ({ a: publico(a), b: publico(b), ...m })),
  });
});

// ---------- Explorar (feed) y Match (swipe) ----------
/**
 * Modo Roomie: ve LUGARES publicados (con foto, precio, condiciones y lo que aporta quien vive ahí).
 * Modo Hogar: ve PERSONAS que buscan lugar.
 * Siempre ordenado por compatibilidad contigo; los incompatibles (filtros duros) no aparecen.
 */
app.get("/api/feed/:id", (req, res) => {
  const yo = obtenerPerfil(req.params.id);
  if (!yo) {
    res.status(404).json({ error: "Perfil no encontrado" });
    return;
  }
  const modo = modoDe(yo);
  const items = listarPerfiles()
    .filter((p) => p.id !== yo.id && modoDe(p) !== modo)
    .map((p) => {
      const lugar = modo === "roomie" ? lugarDe(p.id) : undefined;
      if (modo === "roomie" && !lugar) return null;
      const precio = lugar?.precio ?? yo.precioCuarto;
      const presupuesto = modo === "roomie" ? yo.presupuestoMax : p.presupuestoMax;
      return {
        persona: publico(p),
        lugar: lugar ?? null,
        ...puntuar(yo, p),
        // Nunca dejamos el feed vacío: lo que no pasa un filtro duro se muestra aparte, con el motivo.
        bloqueo: filtroDuro(yo, p),
        diferencia: precio && presupuesto ? presupuesto - precio : null, // >0: le sobra; <0: le falta
        miLike: like(yo.id, p.id) ?? null,
        mutuo: esMutuo(yo.id, p.id),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((x, y) => Number(!!x.bloqueo) - Number(!!y.bloqueo) || y.total - x.total);
  res.json({ modo, items, yo: publico(yo) });
});

app.get("/api/perfiles/:id/lugar", (req, res) => res.json(lugarDe(req.params.id) ?? null));

// ---------- Hogar: la plata de la casa sin peleas ----------

app.post("/api/hogares", (req, res) => {
  const miembros: string[] = Array.isArray(req.body?.miembros) ? req.body.miembros : [];
  if (miembros.length < 2 || miembros.some((m) => !obtenerPerfil(m))) {
    res.status(400).json({ error: "Se necesitan al menos 2 perfiles válidos" });
    return;
  }
  const nombre = String(req.body?.nombre || `Casa de ${miembros.map((m) => obtenerPerfil(m)!.alias.split(" ")[0]).join(" y ")}`).slice(0, 60);
  res.json(crearHogar(miembros, nombre));
});

app.get("/api/perfiles/:id/hogares", (req, res) => res.json(hogaresDe(req.params.id)));

app.get("/api/hogares/:id", (req, res) => {
  const h = obtenerHogar(req.params.id);
  if (!h) {
    res.status(404).json({ error: "Hogar no encontrado" });
    return;
  }
  res.json({ ...h, miembrosInfo: h.miembros.map((m) => obtenerPerfil(m)).filter(Boolean).map((p) => publico(p!)), ...estadoHogar(h) });
});

app.post("/api/hogares/:id/factura", async (req, res) => {
  const h = obtenerHogar(req.params.id);
  const foto = String(req.body?.foto ?? "");
  if (!h || !/^data:image\/(jpeg|png|webp);base64,/.test(foto)) {
    res.status(400).json({ error: "Falta la foto del recibo" });
    return;
  }
  try {
    const factura = await leerFactura(foto);
    if (!factura.esFactura) {
      res.status(422).json({ error: "Eso no parece un recibo. Intenta con otra foto." });
      return;
    }
    const recargo = estimarRecargo(factura);
    res.json({ factura, recargo, partes: dividir(h, factura.monto) });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: "No pudimos leer el recibo, intenta con una foto más nítida." });
  }
});

app.post("/api/hogares/:id/gastos", (req, res) => {
  const h = obtenerHogar(req.params.id);
  const { concepto, categoria = "otro", monto, pagadoPor, fechaLimite = null, recargo = null } = req.body ?? {};
  if (!h || !concepto || !Number.isFinite(monto) || monto <= 0 || !h.miembros.includes(pagadoPor)) {
    res.status(400).json({ error: "Datos del gasto inválidos" });
    return;
  }
  if (recargo && recargo.loAsume !== "todos" && !h.miembros.includes(recargo.loAsume)) {
    res.status(400).json({ error: "Quien asume el recargo no es del hogar" });
    return;
  }
  res.json(agregarGasto(h, { concepto: String(concepto).slice(0, 80), categoria, monto: Math.round(monto), pagadoPor, fechaLimite, recargo }));
});

app.post("/api/hogares/:id/pagos", (req, res) => {
  const h = obtenerHogar(req.params.id);
  const { de, a, monto } = req.body ?? {};
  if (!h || !h.miembros.includes(de) || !h.miembros.includes(a) || de === a || !Number.isFinite(monto) || monto <= 0) {
    res.status(400).json({ error: "Datos del pago inválidos" });
    return;
  }
  res.json(registrarPago(h, de, a, Math.round(monto)));
});

// Reinicio para la demo (solo desde el propio equipo).
app.post("/api/admin/reiniciar", (req, res) => {
  if (req.body?.clave !== (process.env.ADMIN_KEY || "cartago")) {
    res.status(403).json({ error: "No autorizado" });
    return;
  }
  reiniciar(req.body?.demo !== false);
  res.json({ ok: true });
});

const dist = path.resolve("dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const port = Number(process.env.PORT ?? 8787);
app.listen(port, "0.0.0.0", () => console.log(`API Roomies en http://localhost:${port} · IA: ${AI_INFO.provider}/${AI_INFO.model}`));
