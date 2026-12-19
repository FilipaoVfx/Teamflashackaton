import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api, type Pareja, type PerfilPublico } from "../api";
import MatchCard from "../components/MatchCard";
import PactoView from "../components/PactoView";

const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || location.origin;

interface Tablero {
  total: number;
  reales: number;
  mutuos: number;
  recientes: PerfilPublico[];
  parejas: Pareja[];
}

/** Pantalla grande para el auditorio: el público crea su perfil y ve las parejas formarse en vivo. */
export default function TableroView() {
  const [t, setT] = useState<Tablero | null>(null);
  const [qr, setQr] = useState("");
  const [pacto, setPacto] = useState<{ a: string; b: string } | null>(null);

  useEffect(() => {
    QRCode.toDataURL(`${PUBLIC_URL}/#/perfil`, { margin: 1, width: 260 }).then(setQr);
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
      <header className="top">
        <div>
          <h1>Roomies Cartago</h1>
          <p className="sub">No es encontrar roomie. Es poder convivir con él.</p>
        </div>
        <div className="stats">
          <Stat n={t?.total ?? 0} label="perfiles" />
          <Stat n={t?.reales ?? 0} label="del público" />
          <Stat n={t?.mutuos ?? 0} label="matches mutuos" accent />
        </div>
      </header>

      <main className="tablero-body">
        <aside className="col-qr">
          {qr && <img src={qr} alt="QR para crear tu perfil" />}
          <h2>Escanea y cuéntanos cómo vives</h2>
          <p className="muted">30 segundos, por voz o texto.</p>
          <h3>Recién llegados</h3>
          <div className="chips">
            {t?.recientes.map((p) => (
              <span key={p.id} className={`chip ${p.demo ? "soft" : ""}`}>
                {p.alias}
              </span>
            ))}
          </div>
        </aside>

        <section className="col-parejas">
          <h2>Las parejas más compatibles ahora</h2>
          {t?.parejas.map((p) => (
            <MatchCard
              key={p.a.id + p.b.id}
              otro={{ ...p.b, alias: `${p.a.alias} + ${p.b.alias}` }}
              total={p.total}
              convivencia={p.convivencia}
              afinidad={p.afinidad}
              razones={p.razones}
              alertas={p.alertas}
              coincidencias={p.coincidencias}
            >
              <button onClick={() => setPacto({ a: p.a.id, b: p.b.id })}>Generar su pacto de convivencia</button>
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

function Stat({ n, label, accent }: { n: number; label: string; accent?: boolean }) {
  return (
    <div className={`stat ${accent ? "accent" : ""}`}>
      <b>{n}</b>
      <span>{label}</span>
    </div>
  );
}
