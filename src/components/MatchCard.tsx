import { AlertTriangle, Check, Sparkles } from "lucide-react";
import { HORARIO, ROL, pesos, type PerfilPublico } from "../api";

interface Props {
  otro: PerfilPublico;
  titulo?: string;
  total: number;
  convivencia: number;
  afinidad: number;
  razones: string[];
  alertas: string[];
  coincidencias: string[];
  children?: React.ReactNode;
}

export const iniciales = (alias: string) =>
  alias
    .replace(/\(DEMO\)/, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export default function MatchCard({ otro, titulo, total, convivencia, afinidad, razones, alertas, coincidencias, children }: Props) {
  const nombre = titulo ?? otro.alias;
  return (
    <article className="card">
      <div className="match-top">
        <div className="avatar sm" aria-hidden>
          {iniciales(otro.alias)}
        </div>
        <div className="who">
          <h3>{nombre}</h3>
          <p className="muted small" style={{ margin: 0 }}>
            {ROL[otro.rol]} · {HORARIO[otro.horario]}
            {otro.precioCuarto ? ` · ${pesos(otro.precioCuarto)}` : otro.presupuestoMax ? ` · hasta ${pesos(otro.presupuestoMax)}` : ""}
          </p>
        </div>
        <div className="ring" style={{ ["--p" as string]: total }} aria-label={`Compatibilidad ${total} de 100`}>
          <span className="num">{total}</span>
        </div>
      </div>

      <div className="bars">
        <span>Convivencia</span>
        <div className="bar">
          <i style={{ width: `${convivencia}%` }} />
        </div>
        <span className="num">{convivencia}</span>
        <span>Afinidad</span>
        <div className="bar">
          <i style={{ width: `${afinidad}%`, opacity: 0.6 }} />
        </div>
        <span className="num">{afinidad}</span>
      </div>

      <p className="resumen">{otro.resumen}</p>
      {otro.historial.pagos > 0 && (
        <span className="historial">
          <Sparkles size={14} /> {otro.historial.aTiempo} de {otro.historial.pagos} pagos a tiempo con sus roomies
        </span>
      )}
      <ul className="facts">
        {razones.map((r) => (
          <li key={r} className="ok">
            <Check size={16} strokeWidth={2.6} /> {r}
          </li>
        ))}
        {alertas.map((a) => (
          <li key={a} className="warn">
            <AlertTriangle size={16} /> {a}
          </li>
        ))}
      </ul>
      {coincidencias.length > 0 && (
        <div className="chips">
          {coincidencias.map((c) => (
            <span key={c} className="chip">
              {c}
            </span>
          ))}
        </div>
      )}
      {children}
    </article>
  );
}
