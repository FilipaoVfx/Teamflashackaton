import { useEffect, useRef, useState } from "react";
import { Heart, Loader2, RotateCcw, X } from "lucide-react";
import { api, PERFIL_KEY, type FeedItem } from "../api";
import { Detalle, Portada } from "../components/Tarjetas";
import Bienvenida from "./Bienvenida";
import MatchOverlay from "../components/MatchOverlay";

/** Match tipo swipe: derecha = me interesa, izquierda = paso. */
export default function Match() {
  const [id] = useState(() => localStorage.getItem(PERFIL_KEY));
  const [mazo, setMazo] = useState<FeedItem[] | null>(null);
  const [modo, setModo] = useState<"hogar" | "roomie">("roomie");
  const [dx, setDx] = useState(0);
  const [saliendo, setSaliendo] = useState<null | "der" | "izq">(null);
  const [match, setMatch] = useState<FeedItem | null>(null);
  const inicio = useRef<number | null>(null);

  const cargar = () =>
    id &&
    api<{ modo: "hogar" | "roomie"; items: FeedItem[] }>(`/api/feed/${id}`).then((f) => {
      setModo(f.modo);
      setMazo(f.items.filter((i) => i.miLike === null));
    });
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!id) return <Bienvenida />;
  if (!mazo)
    return (
      <p className="muted" style={{ display: "flex", gap: 8 }}>
        <Loader2 className="spin" size={18} /> Preparando tu mazo…
      </p>
    );

  const actual = mazo[0];

  async function decidir(valor: boolean) {
    if (!actual || saliendo) return;
    setSaliendo(valor ? "der" : "izq");
    const r = await api<{ mutuo: boolean }>("/api/likes", { de: id, a: actual.persona.id, valor });
    setTimeout(() => {
      if (valor && r.mutuo) setMatch({ ...actual, mutuo: true });
      setMazo((m) => (m ? m.slice(1) : m));
      setSaliendo(null);
      setDx(0);
    }, 260);
  }

  const onDown = (e: React.PointerEvent) => {
    inicio.current = e.clientX;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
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
        <span className="eyebrow">{modo === "roomie" ? "Modo Roomie" : "Modo Hogar"}</span>
        <h1>Match</h1>
      </section>

      {!actual ? (
        <div className="card" style={{ textAlign: "center" }}>
          <h2>Ya viste todo por ahora</h2>
          <p className="muted">Te avisamos cuando haya alguien nuevo que encaje contigo.</p>
          <button className="ghost" onClick={() => cargar()}>
            <RotateCcw size={18} /> Revisar de nuevo
          </button>
        </div>
      ) : (
        <>
          <div className="mazo">
            {mazo[1] && (
              <div className="swipe-card atras" aria-hidden>
                <Portada item={mazo[1]} alto="54vh" />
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
              <Portada item={actual} alto="54vh" />
              <Detalle item={actual} compacto />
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
      {match && <MatchOverlay item={match} miId={id} onClose={() => setMatch(null)} />}
    </div>
  );
}
