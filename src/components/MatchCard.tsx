import { HORARIO, ROL, pesos, type PerfilPublico } from "../api";

interface Props {
  otro: PerfilPublico;
  total: number;
  convivencia: number;
  afinidad: number;
  razones: string[];
  alertas: string[];
  coincidencias: string[];
  children?: React.ReactNode;
}

export default function MatchCard({ otro, total, convivencia, afinidad, razones, alertas, coincidencias, children }: Props) {
  return (
    <div className="card">
      <div className="card-top">
        <div>
          <h3>{otro.alias}</h3>
          <p className="muted small">
            {ROL[otro.rol]} · {HORARIO[otro.horario]}
            {otro.precioCuarto ? ` · cuarto ${pesos(otro.precioCuarto)}` : otro.presupuestoMax ? ` · hasta ${pesos(otro.presupuestoMax)}` : ""}
            {otro.zona ? ` · ${otro.zona}` : ""}
          </p>
        </div>
        <div className="score">
          <b>{total}</b>
          <span>
            convivencia {convivencia} · afinidad {afinidad}
          </span>
        </div>
      </div>
      <p className="resumen">{otro.resumen}</p>
      {otro.historial.pagos > 0 && (
        <p className="historial">
          ⭐ Historial de convivencia: {otro.historial.aTiempo} de {otro.historial.pagos} pagos a tiempo
        </p>
      )}
      <ul className="razones">
        {razones.map((r) => (
          <li key={r}>✓ {r}</li>
        ))}
        {alertas.map((a) => (
          <li key={a} className="warn">
            ⚠ {a}
          </li>
        ))}
      </ul>
      {coincidencias.length > 0 && (
        <div className="chips">
          {coincidencias.map((c) => (
            <span key={c} className="chip">
              ♥ {c}
            </span>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
