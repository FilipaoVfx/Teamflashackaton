import { useEffect, useState } from "react";
import { COLOR_GRUPO } from "../../shared/grupos";

interface GrupoCtx {
  key: string;
  label: string;
  esencial: boolean;
  n500: number;
  lq: number | null;
  masCercanoM: number | null;
  masCercano: string | null;
  maxM: number | null;
  estado: "deficit" | "saturado" | "ok";
}

interface Ctx {
  radioM: number;
  lugares500: number;
  panaderias500: number;
  grupos: GrupoCtx[];
  recomendaciones: string[];
  sismo: { mmi: number; pgaG: number; pgvCms: number; vs30: number } | null;
  fuentes: string[];
}

const ESTADO = {
  deficit: { label: "Falta", color: "#dc2626" },
  saturado: { label: "Sobra", color: "#d97706" },
  ok: { label: "OK", color: "#16a34a" },
} as const;

/** Qué necesita este sector: lo que hay, lo que falta y lo que sobra a 500 m. */
export default function Contexto({ lat, lng }: { lat: number; lng: number }) {
  const [ctx, setCtx] = useState<Ctx | null>(null);

  useEffect(() => {
    setCtx(null);
    const ac = new AbortController();
    fetch(`/api/contexto?lat=${lat}&lng=${lng}`, { signal: ac.signal })
      .then((r) => r.json())
      .then(setCtx)
      .catch(() => {});
    return () => ac.abort();
  }, [lat, lng]);

  if (!ctx) return <p className="muted small">Analizando el sector…</p>;

  return (
    <div className="ctx">
      <h3>¿Qué necesita este sector hoy?</h3>
      {ctx.sismo && (
        <p className="small">
          <b>Sismo aquí:</b> intensidad MMI {ctx.sismo.mmi} · aceleración del suelo {ctx.sismo.pgaG} g · suelo Vs30{" "}
          {ctx.sismo.vs30} m/s{ctx.sismo.vs30 < 360 ? " (blando, amplifica el sismo)" : ""}
        </p>
      )}
      <ul className="recos">
        {ctx.recomendaciones.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <table className="grupos">
        <thead>
          <tr>
            <th>Servicio</th>
            <th>a {ctx.radioM} m</th>
            <th>Más cercano</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {ctx.grupos.map((g) => (
            <tr key={g.key} title={g.masCercano ?? ""}>
              <td>
                <span className="dot sm" style={{ background: COLOR_GRUPO[g.key] }} />
                {g.label}
              </td>
              <td>{g.n500}</td>
              <td>{g.masCercanoM === null ? "—" : `${g.masCercanoM} m`}</td>
              <td>
                {(g.maxM || g.estado === "saturado") && (
                  <span className="estado" style={{ color: ESTADO[g.estado].color }}>
                    {ESTADO[g.estado].label}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="disclaimer">
        {ctx.lugares500} lugares a {ctx.radioM} m · {ctx.panaderias500} panaderías. Fuentes: {ctx.fuentes.join("; ")}; USGS
        ShakeMap. Un "Falta" puede deberse a cobertura incompleta del dato: validar en campo.
      </p>
    </div>
  );
}
