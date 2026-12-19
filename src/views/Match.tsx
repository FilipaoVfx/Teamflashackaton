import { useEffect, useRef, useState } from "react";
import { Compass, Heart, Loader2, RotateCcw, Sparkles, X } from "lucide-react";
import { api, PERFIL_KEY, type FeedItem } from "../api";
import { DetallePersona, PortadaPersona } from "../components/Tarjetas";
import Bienvenida from "./Bienvenida";
import MatchOverlay from "../components/MatchOverlay";

/** Match tipo swipe: primero la persona y sus características; su lugar aparece dentro de la información. */
export default function Match() {
  const [id] = useState(() => localStorage.getItem(PERFIL_KEY));
  const [todos, setTodos] = useState<FeedItem[] | null>(null);
  const [vistos, setVistos] = useState<string[]>([]);
  const [incluirOtros, setIncluirOtros] = useState(false);
  const [modo, setModo] = useState<"hogar" | "roomie">("roomie");
  const [dx, setDx] = useState(0);
  const [saliendo, setSaliendo] = useState<null | "der" | "izq">(null);
  const [match, setMatch] = useState<FeedItem | null>(null);
  const [aviso, setAviso] = useState("");
  const [error, setError] = useState("");
  const inicio = useRef<number | null>(null);

  const cargar = () => {
    setError("");
    return id &&
    api<{ modo: "hogar" | "roomie"; items: FeedItem[] }>(`/api/feed/${id}`).then((f) => {
      setModo(f.modo);
      setTodos(f.items);
    }).catch((error) => {
      if (error?.status === 404) {
        localStorage.removeItem(PERFIL_KEY);
        location.reload();
        return;
      }
      setError("No pudimos cargar las personas. Revisa tu conexión y vuelve a intentar.");
    });
  };
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!id) return <Bienvenida />;
  if (!todos && error) return <div className="stack"><p className="alert" role="alert">{error}</p><button onClick={cargar}>Reintentar</button></div>;
  if (!todos)
    return (
      <p className="muted" style={{ display: "flex", gap: 8 }}>
        <Loader2 className="spin" size={18} /> Preparando tu mazo…
      </p>
    );

  const pendientes = todos.filter((i) => i.miLike === null && !vistos.includes(i.persona.id));
  const mazo = pendientes.filter((i) => incluirOtros || !i.bloqueo);
  const quedanOtros = pendientes.filter((i) => i.bloqueo).length;
  const actual = mazo[0];

  async function decidir(valor: boolean) {
    if (!actual || saliendo) return;
    setSaliendo(valor ? "der" : "izq");
    let r: { mutuo: boolean };
    try {
      r = await api<{ mutuo: boolean }>("/api/likes", { de: id, a: actual.persona.id, valor });
    } catch {
      setSaliendo(null);
      setDx(0);
      setAviso("No pudimos guardar tu respuesta. Revisa tu conexión y vuelve a intentar.");
      return;
    }
    setTimeout(() => {
      if (valor && r.mutuo) setMatch({ ...actual, mutuo: true });
      else if (valor) setAviso("Le avisamos. Si también le interesas, será un match.");
      setVistos((v) => [...v, actual.persona.id]);
      setSaliendo(null);
      setDx(0);
      setTimeout(() => setAviso(""), 2500);
    }, 260);
  }

  const onDown = (e: React.PointerEvent) => {
    inicio.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => inicio.current !== null && setDx(e.clientX - inicio.current);
  const onUp = () => {
    if (inicio.current === null) return;
    inicio.current = null;
    if (dx > 110) decidir(true);
    else if (dx < -110) decidir(false);
    else setDx(0);
  };
  const offset = saliendo === "der" ? 520 : saliendo === "izq" ? -520 : dx;

  return (
    <div className="stack">
      <section className="hero" style={{ paddingBottom: 0 }}>
        <span className="eyebrow">{modo === "roomie" ? "Modo Roomie · personas con lugar" : "Modo Hogar · personas que buscan"}</span>
        <h1>Match</h1>
        <p className="small">
          {mazo.length} {mazo.length === 1 ? "persona" : "personas"} por conocer{incluirOtros ? " (incluye fuera de tus filtros)" : ""}
        </p>
      </section>

      {!actual ? (
        <div className="card fin-mazo">
          <Sparkles size={32} />
          <h2>Ya viste a todos los que encajan</h2>
          <p className="muted">Mientras llega gente nueva, puedes ampliar tu búsqueda o mirar los lugares en Explorar.</p>
          {!incluirOtros && quedanOtros > 0 && (
            <button className="block" onClick={() => setIncluirOtros(true)}>
              Ver {quedanOtros} más fuera de mis filtros
            </button>
          )}
          <a className="btn ghost block" href="#/explorar">
            <Compass size={18} /> Ir a Explorar
          </a>
          <button
            className="link"
            onClick={() => {
              setVistos([]);
              cargar();
            }}
          >
            <RotateCcw size={15} /> Revisar de nuevo
          </button>
        </div>
      ) : (
        <>
          <div className="mazo">
            {mazo[1] && (
              <div className="swipe-card atras" aria-hidden>
                <PortadaPersona item={mazo[1]} alto="46vh" />
              </div>
            )}
            <div
              className="swipe-card"
              style={{ transform: `translateX(${offset}px) rotate(${offset / 22}deg)`, transition: inicio.current === null ? "transform .26s ease" : "none" }}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              <span className="sello si" style={{ opacity: Math.max(0, Math.min(1, offset / 110)) }}>
                ME INTERESA
              </span>
              <span className="sello no" style={{ opacity: Math.max(0, Math.min(1, -offset / 110)) }}>
                PASO
              </span>
              <PortadaPersona item={actual} alto="46vh" />
              <DetallePersona item={actual} perspectiva={modo} />
            </div>
          </div>
          <div className="botonera">
            <button className="redondo no" aria-label="Paso" onClick={() => decidir(false)}>
              <X size={30} />
            </button>
            <button className="redondo si" aria-label="Me interesa" onClick={() => decidir(true)}>
              <Heart size={30} />
            </button>
          </div>
        </>
      )}
      {aviso && <div className="toast">{aviso}</div>}
      {match && <MatchOverlay item={match} miId={id} onClose={() => setMatch(null)} />}
    </div>
  );
}
