import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeft, FileSignature, Home, Loader2, Printer, Wallet } from "lucide-react";
import { api, type PactoGenerado } from "../api";

/** El protagonista del producto: el acuerdo que previene los conflictos antes de la mudanza. */
export default function PactoView({ a, b, onClose }: { a: string; b: string; onClose?: () => void }) {
  const [pacto, setPacto] = useState<PactoGenerado | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setPacto(null);
    setError("");
    api<PactoGenerado>("/api/pacto", { a, b }).then(setPacto).catch((e) => setError(e.message));
  }, [a, b]);

  return (
    <article className="card pacto">
      <div className="pacto-head">
        <span className="tag">
          <FileSignature size={13} /> Pacto de convivencia
        </span>
        {onClose && (
          <button className="link" onClick={onClose}>
            <ArrowLeft size={16} /> Volver
          </button>
        )}
      </div>
      {error && <p className="alert">{error}</p>}
      {!pacto && !error && (
        <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Loader2 size={18} className="spin" /> Redactando el pacto a la medida de los dos…
        </p>
      )}
      {pacto && (
        <>
          <h2>{pacto.titulo}</h2>
          <h3>
            <Wallet size={18} /> Plata
          </h3>
          <ul>
            <li>
              <b>Arriendo.</b> {pacto.reparto.arriendo}
            </li>
            <li>
              <b>Servicios.</b> {pacto.reparto.servicios}
            </li>
            <li>
              <b>Mercado.</b> {pacto.reparto.mercado}
            </li>
          </ul>
          <h3>
            <Home size={18} /> Reglas de la casa
          </h3>
          <ul>
            {pacto.reglas.map((r) => (
              <li key={r.tema}>
                <b>{r.tema}.</b> {r.acuerdo}
              </li>
            ))}
          </ul>
          <h3>
            <AlertTriangle size={18} /> Puntos sensibles, acordados desde ya
          </h3>
          <ul>
            {pacto.puntosSensibles.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <p className="small">
            <b>Revisión:</b> {pacto.revision}
            <br />
            <b>Si alguien se va:</b> {pacto.salida}
          </p>
          <div className="firmas">
            <div>Firma</div>
            <div>Firma</div>
          </div>
          <p className="fine">
            Acuerdo de convivencia entre roomies{pacto.generadoPor === "ia" ? ", redactado con IA" : ""}. No es un contrato de arrendamiento:
            subarrendar requiere autorización del arrendador (Ley 820 de 2003).
          </p>
          <button className="ghost block" onClick={() => window.print()}>
            <Printer size={18} /> Imprimir o guardar PDF
          </button>
        </>
      )}
    </article>
  );
}
