import { useEffect, useMemo, useState } from "react";
import { Heart, Loader2, SlidersHorizontal } from "lucide-react";
import { api, PERFIL_KEY, type FeedItem, type PerfilPublico } from "../api";
import { Detalle, Portada } from "../components/Tarjetas";
import Bienvenida from "./Bienvenida";
import MatchOverlay from "../components/MatchOverlay";

interface Feed {
  modo: "hogar" | "roomie";
  items: FeedItem[];
  yo: PerfilPublico;
}
interface Filtro {
  id: string;
  label: string;
  fn: (i: FeedItem) => boolean;
}

const tiene = (i: FeedItem, re: RegExp) => !!i.lugar?.condiciones.some((c) => re.test(c));

function filtrosPara(feed: Feed): Filtro[] {
  if (feed.modo === "roomie") {
    const base: Filtro[] = [
      { id: "presu", label: "En mi presupuesto", fn: (i) => i.diferencia === null || i.diferencia >= 0 },
      { id: "bano", label: "Baño propio", fn: (i) => i.lugar?.tipo === "habitacion_bano_propio" || tiene(i, /baño propio/i) },
      { id: "serv", label: "Servicios incluidos", fn: (i) => !!i.lugar?.serviciosIncluidos },
      { id: "aire", label: "Aire o ventilador", fn: (i) => tiene(i, /aire|ventilador/i) },
      { id: "amob", label: "Amoblado", fn: (i) => tiene(i, /amoblad/i) },
      { id: "masc", label: "Aceptan mascotas", fn: (i) => i.persona.aceptaMascotas },
      { id: "ya", label: "Disponible ya", fn: (i) => i.persona.mudanza === "ya" },
    ];
    const zonas = [...new Set(feed.items.map((i) => i.lugar?.zona).filter(Boolean) as string[])];
    return [...base, ...zonas.map((z) => ({ id: `z-${z}`, label: z, fn: (i: FeedItem) => i.lugar?.zona === z }))];
  }
  return [
    { id: "paga", label: "Puede pagar mi cuarto", fn: (i) => i.diferencia === null || i.diferencia >= 0 },
    { id: "est", label: "Estudiantes", fn: (i) => i.persona.ocupacion === "estudiante" || i.persona.ocupacion === "ambos" },
    { id: "trab", label: "Trabajan", fn: (i) => i.persona.ocupacion === "trabaja" || i.persona.ocupacion === "ambos" },
    { id: "nofuma", label: "No fuman", fn: (i) => !i.persona.fuma },
    { id: "ya", label: "Se mudan ya", fn: (i) => i.persona.mudanza === "ya" },
    { id: "orden", label: "Muy ordenados", fn: (i) => i.persona.aseo >= 4 },
  ];
}

/** Feed principal: lugares (Modo Roomie) o personas que buscan (Modo Hogar). Nunca queda vacío. */
export default function Explorar() {
  const [id] = useState(() => localStorage.getItem(PERFIL_KEY));
  const [feed, setFeed] = useState<Feed | null>(null);
  const [filtro, setFiltro] = useState<string | null>(null);
  const [match, setMatch] = useState<FeedItem | null>(null);
  const [error, setError] = useState("");

  const cargar = () => {
    setError("");
    return id && api<Feed>(`/api/feed/${id}`).then(setFeed).catch((error) => {
      if (error?.status === 404) {
        localStorage.removeItem(PERFIL_KEY);
        location.reload();
        return;
      }
      setError("No pudimos cargar los lugares. Revisa tu conexión y vuelve a intentar.");
    });
  };
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Solo se muestran filtros que tienen al menos un resultado, con su conteo.
  const filtros = useMemo(() => (feed ? filtrosPara(feed).map((f) => ({ ...f, n: feed.items.filter(f.fn).length })).filter((f) => f.n > 0) : []), [feed]);
  const activo = filtros.find((f) => f.id === filtro) ?? null;
  const visibles = useMemo(() => (feed?.items ?? []).filter((i) => !activo || activo.fn(i)), [feed, activo]);
  const encajan = visibles.filter((i) => !i.bloqueo);
  const otros = visibles.filter((i) => i.bloqueo);

  if (!id) return <Bienvenida />;
  if (!feed && error) return <div className="stack"><p className="alert" role="alert">{error}</p><button onClick={cargar}>Reintentar</button></div>;
  if (!feed)
    return (
      <p className="muted" style={{ display: "flex", gap: 8 }}>
        <Loader2 className="spin" size={18} /> Buscando lo que te encaja…
      </p>
    );

  async function meInteresa(i: FeedItem) {
    try {
      const r = await api<{ mutuo: boolean }>("/api/likes", { de: id, a: i.persona.id, valor: true });
      if (r.mutuo) setMatch({ ...i, mutuo: true });
      cargar();
    } catch {
      setError("No pudimos guardar tu interés. Revisa tu conexión y toca Me interesa de nuevo.");
    }
  }

  const tarjeta = (i: FeedItem) => (
    <article key={i.persona.id} className={`post ${i.bloqueo ? "apagada" : ""}`}>
      <Portada item={i} alto="250px" />
      <Detalle item={i} perspectiva={feed.modo} />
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
  );

  return (
    <div className="stack">
      {error && <p className="alert" role="alert">{error}</p>}
      <section className="hero" style={{ paddingBottom: 0 }}>
        <span className="eyebrow">{feed.modo === "roomie" ? "Modo Roomie" : "Modo Hogar"}</span>
        <h1>{feed.modo === "roomie" ? <>Tu próximo<br /><em>hogar.</em></> : <>Con quién<br /><em>compartir.</em></>}</h1>
        <p className="small">
          {encajan.length} {encajan.length === 1 ? "encaja" : "encajan"} con tu perfil
          {otros.length ? ` · ${otros.length} más para explorar` : ""}
        </p>
      </section>

      <div className="filtros" role="tablist" aria-label="Filtros">
        <button role="tab" aria-selected={!activo} className={!activo ? "on" : ""} onClick={() => setFiltro(null)}>
          <SlidersHorizontal size={15} /> Todos <span className="n">{feed.items.length}</span>
        </button>
        {filtros.map((f) => (
          <button key={f.id} role="tab" aria-selected={activo?.id === f.id} className={activo?.id === f.id ? "on" : ""} onClick={() => setFiltro(f.id)}>
            {f.label} <span className="n">{f.n}</span>
          </button>
        ))}
      </div>

      {encajan.map(tarjeta)}
      {otros.length > 0 && (
        <div className="section-title">
          <h2>También podrían interesarte</h2>
          <span className="muted small">no pasan alguno de tus filtros</span>
        </div>
      )}
      {otros.map(tarjeta)}
      {match && <MatchOverlay item={match} miId={id} onClose={() => setMatch(null)} />}
    </div>
  );
}
