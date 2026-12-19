import { useEffect, useMemo, useState } from "react";
import { Heart, Loader2 } from "lucide-react";
import { api, PERFIL_KEY, type FeedItem } from "../api";
import { Detalle, Portada } from "../components/Tarjetas";
import Bienvenida from "./Bienvenida";
import MatchOverlay from "../components/MatchOverlay";

interface Feed {
  modo: "hogar" | "roomie";
  items: FeedItem[];
}

const FILTROS_LUGAR = [
  { id: "todos", label: "Todos", fn: () => true },
  { id: "400", label: "≤ $400.000", fn: (i: FeedItem) => (i.lugar?.precio ?? 0) <= 400000 },
  { id: "bano", label: "Baño propio", fn: (i: FeedItem) => i.lugar?.tipo === "habitacion_bano_propio" || !!i.lugar?.condiciones.some((c) => /baño propio/i.test(c)) },
  { id: "serv", label: "Servicios incluidos", fn: (i: FeedItem) => !!i.lugar?.serviciosIncluidos },
  { id: "aire", label: "Aire / ventilador", fn: (i: FeedItem) => !!i.lugar?.condiciones.some((c) => /aire|ventilador/i.test(c)) },
];

/** Feed principal: lugares (Modo Roomie) o personas que buscan (Modo Hogar), ordenados por compatibilidad. */
export default function Explorar() {
  const [id] = useState(() => localStorage.getItem(PERFIL_KEY));
  const [feed, setFeed] = useState<Feed | null>(null);
  const [filtro, setFiltro] = useState("todos");
  const [match, setMatch] = useState<FeedItem | null>(null);

  const cargar = () => id && api<Feed>(`/api/feed/${id}`).then(setFeed).catch(() => localStorage.removeItem(PERFIL_KEY));
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const items = useMemo(() => {
    const f = FILTROS_LUGAR.find((x) => x.id === filtro)!;
    return (feed?.items ?? []).filter((i) => feed?.modo !== "roomie" || f.fn(i));
  }, [feed, filtro]);

  if (!id) return <Bienvenida />;
  if (!feed)
    return (
      <p className="muted" style={{ display: "flex", gap: 8 }}>
        <Loader2 className="spin" size={18} /> Buscando lo que te encaja…
      </p>
    );

  async function meInteresa(i: FeedItem) {
    const r = await api<{ mutuo: boolean }>("/api/likes", { de: id, a: i.persona.id, valor: true });
    if (r.mutuo) setMatch({ ...i, mutuo: true });
    cargar();
  }

  return (
    <div className="stack">
      <section className="hero" style={{ paddingBottom: 0 }}>
        <span className="eyebrow">{feed.modo === "roomie" ? "Modo Roomie · lugares para ti" : "Modo Hogar · roomies para tu lugar"}</span>
        <h1>{feed.modo === "roomie" ? "Lugares que encajan contigo" : "Quién encaja en tu casa"}</h1>
      </section>

      {feed.modo === "roomie" && (
        <div className="filtros" role="tablist" aria-label="Filtros">
          {FILTROS_LUGAR.map((f) => (
            <button key={f.id} role="tab" aria-selected={filtro === f.id} className={filtro === f.id ? "on" : ""} onClick={() => setFiltro(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 && <p className="muted">Nada con ese filtro por ahora.</p>}
      {items.map((i) => (
        <article key={i.persona.id} className="post">
          <Portada item={i} alto="58vh" />
          <Detalle item={i} />
          <div className="acciones">
            {i.mutuo ? (
              <a className="btn" href="#/perfil">
                Es un match · ver
              </a>
            ) : i.miLike ? (
              <button className="ghost" disabled>
                Esperando respuesta…
              </button>
            ) : (
              <button onClick={() => meInteresa(i)}>
                <Heart size={18} /> Me interesa
              </button>
            )}
          </div>
        </article>
      ))}
      {match && <MatchOverlay item={match} miId={id} onClose={() => setMatch(null)} />}
    </div>
  );
}
