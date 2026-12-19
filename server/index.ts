import express from "express";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import OpenAI from "openai";
import { AI_INFO, analyzeDamage } from "./analyze.js";
import { addReport, consolidate, listReports } from "./store.js";
import { ensureShakeMap, getShakeInfo } from "./shakemap.js";
import { contexto } from "./contexto.js";

ensureShakeMap(); // precarga el ShakeMap de USGS al arrancar

const app = express();
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, ia: Boolean(process.env.GEMINI_API_KEY || process.env.OPENROUTER_API_KEY || process.env.OPENAI_API_KEY), ...AI_INFO });
});

app.post("/api/reports", async (req, res) => {
  const { foto, lat, lng, ubicacionAproximada, direccion = "", descripcion = "" } = req.body ?? {};
  const match = typeof foto === "string" ? /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(foto) : null;
  if (!match || typeof lat !== "number" || typeof lng !== "number") {
    res.status(400).json({ error: "Falta la foto o la ubicación." });
    return;
  }
  try {
    const analysis = await analyzeDamage(match[2], match[1], String(descripcion).slice(0, 1000));
    const report = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      lat,
      lng,
      ubicacionAproximada: Boolean(ubicacionAproximada),
      direccion: String(direccion).slice(0, 200),
      descripcion: String(descripcion).slice(0, 1000),
      foto,
      analysis,
    };
    addReport(report);
    res.json(report);
  } catch (err) {
    console.error(err);
    if (err instanceof OpenAI.AuthenticationError) {
      res.status(500).json({ error: "Falta o es inválida la clave de IA en .env" });
    } else if (err instanceof OpenAI.RateLimitError && err.code === "insufficient_quota") {
      res.status(402).json({ error: "La cuenta de IA no tiene créditos." });
    } else if (err instanceof OpenAI.APIError && err.status === 402) {
      res.status(402).json({ error: "La cuenta de IA no tiene créditos." });
    } else if (err instanceof OpenAI.RateLimitError) {
      res.status(429).json({ error: "Demasiadas solicitudes, intenta en unos segundos." });
    } else if (err instanceof OpenAI.APIError) {
      res.status(502).json({ error: `Error de IA (${err.status}).` });
    } else {
      res.status(500).json({ error: err instanceof Error ? err.message : "Error desconocido" });
    }
  }
});

app.get("/api/shakemap", async (_req, res) => {
  const info = await getShakeInfo();
  if (!info) {
    res.status(503).json({ error: "ShakeMap de USGS no disponible por ahora." });
    return;
  }
  res.set("Cache-Control", "public, max-age=3600").json(info);
});

app.get("/api/contexto", async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    res.status(400).json({ error: "lat y lng son obligatorios" });
    return;
  }
  res.json(await contexto(lat, lng));
});

app.get("/api/predios", (_req, res) => {
  res.json({ predios: consolidate(), totalReportes: listReports().length });
});

// En producción servimos el build de Vite.
const dist = path.resolve("dist");
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

const port = Number(process.env.PORT ?? 8787);
app.listen(port, "0.0.0.0", () => console.log(`API Reconstruye en http://localhost:${port} · IA: ${AI_INFO.provider}/${AI_INFO.model}`));
