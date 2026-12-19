import { useState } from "react";
import Avatar from "boring-avatars";
import { AlertTriangle, BedDouble, CalendarDays, Check, Gift, MapPin, ShieldCheck, Sparkles, Wallet, Zap, Ban } from "lucide-react";
import { HORARIO, MUDANZA, haceDias, pesos, type FeedItem, type PerfilPublico } from "../api";

const TIPO_LUGAR = {
  habitacion: "Habitación",
  habitacion_bano_propio: "Habitación con baño",
  apartamento_compartido: "Apartamento compartido",
  casa_compartida: "Casa compartida",
} as const;
const PALETA = ["#403b53", "#d7d0ed", "#8960ed", "#252230", "#afa0ce"];
const limpio = (alias: string) => alias.replace(" (DEMO)", "");

/** Foto de la persona si la subió; si no, un avatar ilustrado único (sin usar fotos de personas reales). */
export function Persona({ p, size }: { p: PerfilPublico; size: number }) {
  if (p.foto) return <img className="persona-foto" src={p.foto} alt="" style={{ width: size, height: size }} />;
  return <Avatar name={p.id + p.alias} size={size} variant="bauhaus" colors={PALETA} square />;
}

const NIVEL = (n: number) => ["muy bajo", "bajo", "medio", "alto", "muy alto"][n - 1];

// ---------------------------------------------------------------------------
// Explorar: primero el LUGAR
// ---------------------------------------------------------------------------
export function Portada({ item, alto = "58vh" }: { item: FeedItem; alto?: string }) {
  const [rotas, setRotas] = useState<string[]>([]);
  const fotos = (item.lugar?.fotos ?? []).filter((f) => !rotas.includes(f));
  const l = item.lugar;
  const titulo = l ? l.titulo : limpio(item.persona.alias);
  const sub = l ? [l.zona, TIPO_LUGAR[l.tipo]].filter(Boolean).join(" · ") : [HORARIO[item.persona.horario], item.persona.zona].filter(Boolean).join(" · ");
  const precio = l?.precio ?? item.persona.presupuestoMax;

  return (
    <div className="portada" style={{ height: alto }}>
      {fotos.length > 0 ? (
        <div className="carrusel">
          {fotos.map((f) => (
            <img key={f} src={f} alt="" draggable={false} onError={() => setRotas((r) => [...r, f])} />
          ))}
        </div>
      ) : l ? (
        <div className="sin-foto" aria-hidden>
          <BedDouble size={72} strokeWidth={1.4} />
        </div>
      ) : (
        <div className="portada-persona" aria-hidden>
          <Persona p={item.persona} size={260} />
        </div>
      )}
      <div className="portada-top">
        {(item.persona.demo || l?.demo) && <span className="pill">DEMO</span>}
        {fotos.length > 1 && <span className="pill">{fotos.length} fotos</span>}
        <span className={`pill score-pill ${item.bloqueo ? "off" : ""}`}>
          <b className="num">{item.total}</b>% compatible
        </span>
      </div>
      <div className="portada-info">
        {precio ? (
          <p className="precio num">
            {pesos(precio)}
            <small>{l ? " /mes" : " máx."}</small>
          </p>
        ) : null}
        <h2>{titulo}</h2>
        <p className="sub">
          <MapPin size={14} /> {sub || "Cartago"}
          {l?.serviciosIncluidos ? " · servicios incluidos" : ""}
        </p>
      </div>
    </div>
  );
}

/** Datos prácticos: presupuesto, disponibilidad, publicación y aviso de energía de Cartago. */
function Datos({ item, perspectiva }: { item: FeedItem; perspectiva: "roomie" | "hogar" }) {
  const l = item.lugar;
  const aire = l?.condiciones.some((c) => /aire/i.test(c)) && !l.serviciosIncluidos;
  return (
    <div className="datos">
      {item.bloqueo && (
        <span className="dato bloqueo">
          <Ban size={15} /> No encaja: {item.bloqueo.toLowerCase()}
        </span>
      )}
      {item.diferencia !== null && (
        <span className={`dato ${item.diferencia >= 0 ? "ok" : "warn"}`}>
          <Wallet size={15} />
          {perspectiva === "roomie"
            ? item.diferencia >= 0
              ? `En tu presupuesto · te sobran ${pesos(item.diferencia).replace("—", "$0")}`
              : `${pesos(-item.diferencia)} por encima de tu presupuesto`
            : item.diferencia >= 0
              ? `Puede pagar tu cuarto · margen ${pesos(item.diferencia).replace("—", "$0")}`
              : `Su presupuesto está ${pesos(-item.diferencia)} por debajo de tu precio`}
        </span>
      )}
      <span className="dato">
        <CalendarDays size={15} /> {MUDANZA[item.persona.mudanza]}
        {l ? ` · publicado ${haceDias(l.createdAt)}` : ""}
      </span>
      {aire && (
        <span className="dato warn">
          <Zap size={15} /> Tiene aire y los servicios van aparte: en Cartago, consumir más del 110 % del promedio activa un recargo en la energía.
        </span>
      )}
    </div>
  );
}

function Encaje({ item, compacto }: { item: FeedItem; compacto?: boolean }) {
  return (
    <>
      <ul className="facts">
        {item.razones.slice(0, compacto ? 3 : 4).map((r) => (
          <li key={r} className="ok">
            <Check size={15} strokeWidth={2.6} /> {r}
          </li>
        ))}
        {item.alertas.slice(0, compacto ? 2 : 3).map((a) => (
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
    </>
  );
}

export function Detalle({ item, perspectiva = "roomie" }: { item: FeedItem; perspectiva?: "roomie" | "hogar" }) {
  const l = item.lugar;
  const p = item.persona;
  return (
    <div className="detalle">
      <Datos item={item} perspectiva={perspectiva} />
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
          {l.reglas.length > 0 && (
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
        <span className="avatar-wrap">
          <Persona p={p} size={44} />
        </span>
        <div>
          <b>
            {l ? "Vive ahí: " : ""}
            {limpio(p.alias)}
          </b>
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
      <Encaje item={item} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Match: primero la PERSONA; su lugar va dentro de la información
// ---------------------------------------------------------------------------
export function PortadaPersona({ item, alto = "50vh" }: { item: FeedItem; alto?: string }) {
  const p = item.persona;
  const rasgos = [HORARIO[p.horario], p.trabajaDesdeCasa ? "Trabaja desde casa" : null, p.fuma ? "Fuma" : "No fuma", p.tieneMascota ? "Tiene mascota" : null].filter(Boolean);
  return (
    <div className="portada persona" style={{ height: alto }}>
      <div className="portada-persona" aria-hidden>
        <Persona p={p} size={300} />
      </div>
      <div className="portada-top">
        {p.demo && <span className="pill">DEMO</span>}
        <span className={`pill score-pill ${item.bloqueo ? "off" : ""}`}>
          <b className="num">{item.total}</b>% compatible
        </span>
      </div>
      <div className="portada-info">
        <h2 style={{ fontSize: "1.7rem" }}>{limpio(p.alias)}</h2>
        <p className="sub">
          {p.modo === "hogar" ? "Tiene lugar" : "Busca lugar"}
          {p.zona ? ` · ${p.zona}` : ""}
          {p.modo === "roomie" && p.presupuestoMax ? ` · hasta ${pesos(p.presupuestoMax)}` : ""}
        </p>
        <div className="chips" style={{ marginTop: "0.5rem" }}>
          {rasgos.map((r) => (
            <span key={r} className="chip glass">
              {r}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DetallePersona({ item, perspectiva }: { item: FeedItem; perspectiva: "roomie" | "hogar" }) {
  const p = item.persona;
  const l = item.lugar;
  return (
    <div className="detalle">
      <p className="resumen">{p.resumen}</p>
      <div className="stats-row">
        <div className="stat-mini">
          <b>{NIVEL(p.aseo)}</b>
          <span>Orden y aseo</span>
        </div>
        <div className="stat-mini">
          <b>{NIVEL(p.ruido)}</b>
          <span>Ruido</span>
        </div>
        <div className="stat-mini">
          <b>{NIVEL(p.visitas)}</b>
          <span>Visitas</span>
        </div>
      </div>
      <div className="chips">
        {[...new Set([...p.hobbies, ...p.gustos])].slice(0, 6).map((h) => (
          <span key={h} className="chip soft">
            {h}
          </span>
        ))}
      </div>
      {p.historial.pagos > 0 && (
        <span className="historial">
          <Sparkles size={13} /> {p.historial.aTiempo}/{p.historial.pagos} pagos a tiempo con sus roomies
        </span>
      )}
      {p.noNegociables.length > 0 && (
        <p className="small" style={{ margin: 0 }}>
          <b>No negocia:</b> {p.noNegociables.join(", ")}
        </p>
      )}
      <Encaje item={item} compacto />
      <Datos item={item} perspectiva={perspectiva} />
      {l && (
        <div className="lugar-card">
          {l.fotos[0] && <img src={l.fotos[0]} alt="" draggable={false} />}
          <div>
            <span className="eyebrow">Su lugar</span>
            <b>{l.titulo}</b>
            <span className="muted small">
              {pesos(l.precio)} /mes · {l.zona}
              {l.serviciosIncluidos ? " · servicios incluidos" : ""}
            </span>
            <div className="chips">
              {l.condiciones.slice(0, 4).map((c) => (
                <span key={c} className="chip">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
