import { useState } from "react";
import { CARTAGO, ELEMENTO, SEVERIDAD, type Report } from "../types";

/** Reduce la foto en el celular antes de subirla (más rápido con datos móviles). */
async function resize(file: File, max = 1280): Promise<string> {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function getPosition(): Promise<{ lat: number; lng: number; aprox: boolean }> {
  return new Promise((resolve) => {
    const fallback = () =>
      resolve({
        lat: CARTAGO[1] + (Math.random() - 0.5) * 0.01,
        lng: CARTAGO[0] + (Math.random() - 0.5) * 0.01,
        aprox: true,
      });
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, aprox: false }),
      fallback,
      { enableHighAccuracy: true, timeout: 8000 },
    );
  });
}

export default function Reportar() {
  const [foto, setFoto] = useState("");
  const [direccion, setDireccion] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "ok" | "error">("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Report | null>(null);

  async function enviar() {
    setEstado("enviando");
    setError("");
    try {
      const pos = await getPosition();
      const r = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          foto,
          lat: pos.lat,
          lng: pos.lng,
          ubicacionAproximada: pos.aprox,
          direccion,
          descripcion,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "No se pudo enviar");
      setResult(j);
      setEstado("ok");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setEstado("error");
    }
  }

  if (estado === "ok" && result) {
    const a = result.analysis;
    return (
      <div className="mobile">
        <h1>¡Reporte recibido!</h1>
        <div className="badge" style={{ background: SEVERIDAD[a.severidad].color }}>
          {SEVERIDAD[a.severidad].label}
        </div>
        <p>
          <b>{ELEMENTO[a.elemento]}:</b> {a.tipo_dano}
        </p>
        {a.riesgo_inmediato && (
          <p className="alert">⚠️ Posible riesgo inmediato: sal de la zona afectada y llama al 123.</p>
        )}
        <p>
          <b>Qué hacer mientras llega la visita:</b> {a.recomendacion_ciudadano}
        </p>
        <p className="disclaimer">Esto es un triaje para priorizar la visita del ingeniero, no un dictamen.</p>
        <button
          onClick={() => {
            setFoto("");
            setDescripcion("");
            setResult(null);
            setEstado("idle");
          }}
        >
          Reportar otro daño
        </button>
      </div>
    );
  }

  return (
    <div className="mobile">
      <h1>Reporta un daño</h1>
      <p className="muted">Sismo del 10 de agosto · Cartago</p>

      <label className="photo">
        {foto ? <img src={foto} alt="Vista previa" /> : <span>📷 Toma una foto del daño</span>}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setFoto(await resize(f));
          }}
        />
      </label>

      <input placeholder="Dirección o barrio" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
      <textarea
        rows={4}
        placeholder="Cuéntanos (puedes dictar con el micrófono del teclado): ¿cuántas personas viven ahí? ¿hay adultos mayores o niños? ¿pueden seguir viviendo en la casa?"
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
      />

      <button disabled={!foto || estado === "enviando"} onClick={enviar}>
        {estado === "enviando" ? "Analizando con IA…" : "Enviar reporte"}
      </button>
      {estado === "error" && <p className="alert">{error}</p>}
    </div>
  );
}
