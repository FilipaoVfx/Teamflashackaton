import { useState } from "react";
import { AlertTriangle, BedDouble, Check, Gift, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { HORARIO, pesos, type FeedItem } from "../api";
import { iniciales } from "./MatchCard";

const TIPO_LUGAR = {
  habitacion: "Habitación",
  habitacion_bano_propio: "Habitación con baño",
  apartamento_compartido: "Apartamento compartido",
  casa_compartida: "Casa compartida",
} as const;

/** Portada: fotos reales del lugar (carrusel) o, si no hay, una portada generada sin foto. */
export function Portada({ item, alto = "62vh" }: { item: FeedItem; alto?: string }) {
  const [rotas, setRotas] = useState<string[]>([]);
  const fotos = (item.lugar?.fotos ?? []).filter((f) => !rotas.includes(f));
  const titulo = item.lugar ? item.lugar.titulo : item.persona.alias.replace(" (DEMO)", "");
  const sub = item.lugar
    ? [item.lugar.zona, TIPO_LUGAR[item.lugar.tipo]].filter(Boolean).join(" · ")
    : [HORARIO[item.persona.horario], item.persona.zona].filter(Boolean).join(" · ");
  const precio = item.lugar?.precio ?? item.persona.presupuestoMax;

  return (
    <div className="portada" style={{ height: alto }}>
      {fotos.length > 0 ? (
        <div className="carrusel">
          {fotos.map((f) => (
            <img key={f} src={f} alt="" draggable={false} onError={() => setRotas((r) => [...r, f])} />
          ))}
        </div>
      ) : (
        <div className="sin-foto" aria-hidden>
          {item.lugar ? <BedDouble size={72} strokeWidth={1.4} /> : <span className="iniciales">{iniciales(item.persona.alias)}</span>}
        </div>
      )}
      <div className="portada-top">
        {(item.persona.demo || item.lugar?.demo) && <span className="pill">DEMO</span>}
        {fotos.length > 1 && <span className="pill">{fotos.length} fotos</span>}
        <span className="pill score-pill">
          <b className="num">{item.total}</b>% compatible
        </span>
      </div>
      <div className="portada-info">
        {precio ? (
          <p className="precio num">
            {pesos(precio)}
            <small>{item.lugar ? " /mes" : " máx."}</small>
          </p>
        ) : null}
        <h2>{titulo}</h2>
        <p className="sub">
          <MapPin size={14} /> {sub || "Cartago"}
          {item.lugar?.serviciosIncluidos ? " · servicios incluidos" : ""}
        </p>
      </div>
    </div>
  );
}

/** Detalle bajo la portada: condiciones, lo que aporta la persona y por qué encajan. */
export function Detalle({ item, compacto = false }: { item: FeedItem; compacto?: boolean }) {
  const l = item.lugar;
  const p = item.persona;
  return (
    <div className="detalle">
      {l && (
        <>
          <p className="resumen">{l.descripcion}</p>
          <h4>Lo que ofrece</h4>
          <div className="chips">
            {l.condiciones.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
          {l.aporta.length > 0 && (
            <>
              <h4>
                <Gift size={14} /> Lo que aporta quien vive ahí
              </h4>
              <div className="chips">
                {l.aporta.map((c) => (
                  <span key={c} className="chip soft">
                    {c}
                  </span>
                ))}
              </div>
            </>
          )}
          {!compacto && l.reglas.length > 0 && (
            <>
              <h4>
                <ShieldCheck size={14} /> Reglas de la casa
              </h4>
              <p className="muted small" style={{ margin: 0 }}>
                {l.reglas.join(" · ")}
              </p>
            </>
          )}
        </>
      )}

      <div className="anfitrion">
        <div className="avatar sm">{iniciales(p.alias)}</div>
        <div>
          <b>{l ? "Vive ahí: " : ""}{p.alias.replace(" (DEMO)", "")}</b>
          <p className="muted small" style={{ margin: 0 }}>
            {p.resumen}
          </p>
          {p.historial.pagos > 0 && (
            <span className="historial">
              <Sparkles size={13} /> {p.historial.aTiempo}/{p.historial.pagos} pagos a tiempo
            </span>
          )}
        </div>
      </div>

      <ul className="facts">
        {item.razones.slice(0, compacto ? 2 : 4).map((r) => (
          <li key={r} className="ok">
            <Check size={15} strokeWidth={2.6} /> {r}
          </li>
        ))}
        {item.alertas.slice(0, compacto ? 1 : 3).map((a) => (
          <li key={a} className="warn">
            <AlertTriangle size={15} /> {a}
          </li>
        ))}
      </ul>
      {item.coincidencias.length > 0 && (
        <div className="chips">
          {item.coincidencias.slice(0, 6).map((c) => (
            <span key={c} className="chip">
              ♥ {c}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
