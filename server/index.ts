import express from "express";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";
import { AI_INFO, hayIA } from "./ai.js";
import { extraerPerfil, type Perfil } from "./perfil.js";
import { agregarPerfil, esMutuo, like, listarPerfiles, obtenerPerfil, registrarLike, reiniciar, totalMutuos } from "./store.js";
import { matchesDe, mejoresParejas } from "./match.js";
import { generarPacto } from "./pacto.js";

const app = express();
app.use(express.json({ limit: "200kb" }));

/** Vista pública de un perfil: nunca incluye el contacto ni el texto original. */
const publico = ({ contacto: _c, texto: _t, ...p }: Perfil) => p;

app.get("/api/health", (_req, res) => res.json({ ok: true, ia: hayIA(), ...AI_INFO }));

app.post("/api/perfiles", async (req, res) => {
  const alias = String(req.body?.alias ?? "").trim().slice(0, 40);
  const texto = String(req.body?.texto ?? "").trim().slice(0, 2000);
  const contacto = String(req.body?.contacto ?? "").replace(/[^\d+]/g, "").slice(0, 20);
  if (!alias || texto.length < 20) {
    res.status(400).json({ error: "Escribe tu alias y cuéntanos un poco más de ti (mínimo 20 caracteres)." });
    return;
  }
  try {
    const ia = await extraerPerfil(alias, texto);
    const perfil: Perfil = { ...ia, id: randomUUID(), alias, contacto, texto, createdAt: new Date().toISOString(), demo: false };
    agregarPerfil(perfil);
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
