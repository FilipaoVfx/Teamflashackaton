import { useEffect, useState } from "react";
import QRCode from "qrcode";
import MapView, { type Capas } from "../components/MapView";
import Contexto from "../components/Contexto";
import { ELEMENTO, SEVERIDAD, type Predio } from "../types";

const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || location.origin;

export default function Dashboard() {
  const [predios, setPredios] = useState<Predio[]>([]);
  const [total, setTotal] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [qr, setQr] = useState("");
  const [pick, setPick] = useState<{ lat: number; lng: number } | null>(null);
  const [capas, setCapas] = useState<Capas>({ sismo: true, lugares: true });

  useEffect(() => {
    QRCode.toDataURL(`${PUBLIC_URL}/#/reportar`, { margin: 1, width: 220 }).then(setQr);
  }, []);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch("/api/predios");
        const j = await r.json();
        if (alive) {
          setPredios(j.predios);
          setTotal(j.totalReportes);
        }
      } catch {
        /* reintenta en el próximo ciclo */
      }
    };
    load();
    const t = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const urgentes = predios.filter((p) => p.estado === "verificar_urgente").length;
  const sel = predios.find((p) => p.id === selected);

  return (
    <div className="dash">
      <header className="top">
        <div>
          <h1>Reconstruye Cartago</h1>
          <p className="sub">De la foto del daño a la visita del ingeniero, sin papeleo.</p>
        </div>
        <div className="stats">
          <Stat n={total} label="reportes" />
          <Stat n={predios.length} label="predios" />
          <Stat n={urgentes} label="verificar urgente" accent />
        </div>
      </header>

      <main className="body">
        <div className="mapwrap">
          <MapView
            predios={predios}
            selectedId={selected}
            onSelect={(id) => {
              setPick(null);
              setSelected(id);
            }}
            onPick={(lat, lng) => {
              setSelected(null);
              setPick({ lat, lng });
            }}
            pick={pick}
            capas={capas}
          />
          <div className="layers">
            <label>
              <input type="checkbox" checked={capas.sismo} onChange={(e) => setCapas({ ...capas, sismo: e.target.checked })} />
              Intensidad del sismo (USGS)
            </label>
            <label>
              <input type="checkbox" checked={capas.lugares} onChange={(e) => setCapas({ ...capas, lugares: e.target.checked })} />
              Servicios existentes (Overture)
            </label>
            <span className="hint">Haz clic en cualquier punto para ver qué necesita ese sector</span>
          </div>
        </div>

        <aside className="side">
          <div className="qr">
            {qr && <img src={qr} alt="QR para reportar un daño" />}
            <div>
              <strong>Reporta un daño</strong>
              <p>Escanea, toma la foto y mira cómo aparece en el mapa.</p>
            </div>
          </div>

          {sel ? (
            <Detail p={sel} onBack={() => setSelected(null)} />
          ) : pick ? (
            <div className="detail">
              <button className="link" onClick={() => setPick(null)}>
                ← Volver a la cola
              </button>
              <Contexto lat={pick.lat} lng={pick.lng} />
            </div>
          ) : (
            <>
              <h2>Cola de visitas priorizada</h2>
              {predios.length === 0 && <p className="muted">Aún no hay reportes.</p>}
              <ol className="queue">
                {predios.map((p) => (
                  <li key={p.id} onClick={() => setSelected(p.id)}>
                    <span className="dot" style={{ background: SEVERIDAD[p.severidadMax].color }} />
                    <div className="grow">
                      <div className="row">
                        <strong>{p.direccion || "Sin dirección"}</strong>
                        <span className="prio">{p.prioridad}</span>
                      </div>
                      <div className="muted small">
                        {SEVERIDAD[p.severidadMax].label} · {ELEMENTO[p.ultimo.analysis.elemento]} · {p.reportes}{" "}
                        {p.reportes === 1 ? "foto" : "fotos"}
                        {p.vulnerables && " · población vulnerable"}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          )}
          <p className="disclaimer">
            Triaje asistido por IA para priorizar visitas técnicas. No reemplaza la evaluación de un ingeniero.
          </p>
        </aside>
      </main>
    </div>
  );
}

function Stat({ n, label, accent }: { n: number; label: string; accent?: boolean }) {
  return (
    <div className={`stat ${accent ? "accent" : ""}`}>
      <b>{n}</b>
      <span>{label}</span>
    </div>
  );
}

function Detail({ p, onBack }: { p: Predio; onBack: () => void }) {
  const a = p.ultimo.analysis;
  return (
    <div className="detail">
      <button className="link" onClick={onBack}>
        ← Volver a la cola
      </button>
      <img src={p.ultimo.foto} alt="Foto del daño" />
      <h2>{p.direccion || "Sin dirección"}</h2>
      <div className="badge" style={{ background: SEVERIDAD[p.severidadMax].color }}>
        {SEVERIDAD[p.severidadMax].label}
        {p.riesgoInmediato && " · riesgo inmediato"}
      </div>
      <dl>
        <dt>Elemento</dt>
        <dd>{ELEMENTO[a.elemento]}</dd>
        <dt>Daño</dt>
        <dd>{a.tipo_dano}</dd>
        <dt>Material probable</dt>
        <dd>{a.material_probable.replace("_", " ")}</dd>
        <dt>Evidencia</dt>
        <dd>
          {p.reportes} {p.reportes === 1 ? "reporte" : "reportes"} · confianza {Math.round(p.confianza * 100)}%
        </dd>
        <dt>Prioridad</dt>
        <dd>{p.prioridad}</dd>
        {p.ultimo.ubicacionAproximada && (
          <>
            <dt>Ubicación</dt>
            <dd>Aproximada (sin GPS)</dd>
          </>
        )}
      </dl>
      <p>{a.justificacion}</p>
      {p.ultimo.descripcion && <blockquote>“{p.ultimo.descripcion}”</blockquote>}
      <Contexto lat={p.lat} lng={p.lng} />
    </div>
  );
}
