import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { FileSignature, Heart } from "lucide-react";
import { api, type Pareja, type PerfilPublico } from "../api";
import MatchCard from "../components/MatchCard";
import PactoView from "../components/PactoView";
import type { Tema } from "../tema";

const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || location.origin;

interface Tablero {
  total: number;
  reales: number;
  mutuos: number;
  recientes: PerfilPublico[];
  parejas: Pareja[];
}

/** Pantalla grande para el auditorio: el público crea su perfil y ve las parejas formarse en vivo. */
export default function TableroView({ tema, onTema }: { tema: Tema; onTema: (t: Tema) => void }) {
  const [t, setT] = useState<Tablero | null>(null);
  const [qr, setQr] = useState("");
  const [pacto, setPacto] = useState<{ a: string; b: string } | null>(null);

  useEffect(() => {
    QRCode.toDataURL(`${PUBLIC_URL}/#/perfil`, { margin: 1, width: 300, color: { dark: "#14112b", light: "#ffffff" } }).then(setQr);
    let vivo = true;
    const cargar = () => api<Tablero>("/api/tablero").then((x) => vivo && setT(x)).catch(() => {});
    cargar();
    const iv = setInterval(cargar, 3000);
    return () => {
      vivo = false;
      clearInterval(iv);
    };
  }, []);

  return (
    <div className="tablero">
      <header className="tablero-top">
        <div>
          <div className="brand" style={{ marginBottom: "0.6rem" }}>
            <span className="brand-mark">
              <Heart size={16} strokeWidth={2.6} />
            </span>
            Roomies Cartago
          </div>
          <h1>No es encontrar roomie. Es poder convivir.</h1>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.8rem" }}>
          <div className="theme-switch" role="group" aria-label="Variante visual">
            <button className={tema === "aura" ? "on" : ""} onClick={() => onTema("aura")}>
              Aura
            </button>
            <button className={tema === "noche" ? "on" : ""} onClick={() => onTema("noche")}>
              Noche
            </button>
          </div>
          <div className="kpis">
            <div className="kpi">
              <b className="num">{t?.total ?? 0}</b>
              <span>perfiles</span>
            </div>
            <div className="kpi">
              <b className="num">{t?.reales ?? 0}</b>
              <span>del público</span>
            </div>
            <div className="kpi accent">
              <b className="num">{t?.mutuos ?? 0}</b>
              <span>matches mutuos</span>
            </div>
          </div>
        </div>
      </header>

      <main className={`tablero-body ${pacto ? "con-pacto" : ""}`}>
        <aside className="card col-qr">
          <span className="eyebrow">Únete en 30 segundos</span>
          <div className="qr">{qr && <img src={qr} alt="QR para crear tu perfil" />}</div>
          <h2>Escanea y cuéntanos cómo vives</h2>
          <p className="muted small" style={{ margin: 0 }}>
            Por voz o por texto. Sin cédula.
          </p>
          <div className="chips" style={{ justifyContent: "center", marginTop: "0.4rem" }}>
            {t?.recientes.map((p) => (
              <span key={p.id} className={`chip ${p.demo ? "soft" : ""}`}>
                {p.alias}
              </span>
            ))}
          </div>
        </aside>

        <section className="col-parejas stagger">
          {t?.parejas.map((p) => (
            <MatchCard
              key={p.a.id + p.b.id}
              otro={p.b}
              titulo={`${p.a.alias.replace(" (DEMO)", "")} + ${p.b.alias.replace(" (DEMO)", "")}`}
              total={p.total}
              convivencia={p.convivencia}
              afinidad={p.afinidad}
              razones={p.razones}
              alertas={p.alertas}
              coincidencias={p.coincidencias}
            >
              <div className="acciones">
                <button onClick={() => setPacto({ a: p.a.id, b: p.b.id })}>
                  <FileSignature size={18} /> Generar su pacto
                </button>
              </div>
            </MatchCard>
          ))}
        </section>

        {pacto && (
          <section className="col-pacto">
            <PactoView a={pacto.a} b={pacto.b} onClose={() => setPacto(null)} />
          </section>
        )}
      </main>
    </div>
  );
}
