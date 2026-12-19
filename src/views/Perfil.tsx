import { useEffect, useState } from "react";
import { FileSignature, Home, LogOut } from "lucide-react";
import { api, HORARIO, PERFIL_KEY, ROL, pesos, type FeedItem, type Lugar, type PerfilPublico } from "../api";
import { Persona } from "../components/Tarjetas";
import PactoView from "../components/PactoView";
import Bienvenida from "./Bienvenida";

/** Mi perfil, mi lugar (Modo Hogar) y mis matches. El pacto es una acción secundaria del match. */
export default function Perfil() {
  const [id] = useState(() => localStorage.getItem(PERFIL_KEY));
  const [yo, setYo] = useState<PerfilPublico | null>(null);
  const [matches, setMatches] = useState<FeedItem[]>([]);
  const [pendientes, setPendientes] = useState<FeedItem[]>([]);
  const [lugar, setLugar] = useState<Lugar | null>(null);
  const [pactoCon, setPactoCon] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api<{ yo: PerfilPublico; items: FeedItem[] }>(`/api/feed/${id}`)
      .then((r) => {
        setYo(r.yo);
        setMatches(r.items.filter((m) => m.mutuo));
        setPendientes(r.items.filter((m) => m.miLike && !m.mutuo));
      })
      .catch(() => localStorage.removeItem(PERFIL_KEY));
    api<Lugar | null>(`/api/perfiles/${id}/lugar`).then(setLugar);
  }, [id]);

  if (!id) return <Bienvenida />;
  if (!yo) return <p className="muted">Cargando…</p>;
  if (pactoCon) return <PactoView a={id} b={pactoCon} onClose={() => setPactoCon(null)} />;

  async function crearHogar(otro: string) {
    const h = await api<{ id: string }>("/api/hogares", { miembros: [id, otro] });
    localStorage.setItem("roomies-hogar-id", h.id);
    location.hash = `#/hogar/${h.id}`;
  }

  return (
    <div className="stack">
      <section className="card yo">
        <div className="yo-head">
          <div className="avatar persona-av">
            <Persona p={yo} size={52} />
          </div>
          <div>
            <span className="eyebrow">{yo.modo === "hogar" ? "Modo Hogar" : "Modo Roomie"}</span>
            <h2>{yo.alias}</h2>
          </div>
        </div>
        <p className="resumen" style={{ margin: 0 }}>
          {yo.resumen}
        </p>
        <div className="stats-row">
          <div className="stat-mini">
            <b className="num">{yo.aseo}/5</b>
            <span>Aseo</span>
          </div>
          <div className="stat-mini">
            <b className="num">{yo.ruido}/5</b>
            <span>Ruido</span>
          </div>
          <div className="stat-mini">
            <b className="num">{yo.visitas}/5</b>
            <span>Visitas</span>
          </div>
        </div>
        <div className="chips">
          <span className="chip">{ROL[yo.rol]}</span>
          <span className="chip">{HORARIO[yo.horario]}</span>
          {yo.presupuestoMax && <span className="chip">hasta {pesos(yo.presupuestoMax)}</span>}
          {[...new Set([...yo.hobbies, ...yo.gustos])].map((h) => (
            <span key={h} className="chip soft">
              {h}
            </span>
          ))}
        </div>
      </section>

      {lugar && (
        <section className="card">
          <span className="eyebrow">Tu lugar publicado</span>
          {lugar.fotos[0] && <img className="lugar-mini" src={lugar.fotos[0]} alt="" />}
          <h3 style={{ marginTop: "0.5rem" }}>{lugar.titulo}</h3>
          <p className="muted small" style={{ margin: "0.2rem 0 0.5rem" }}>
            {pesos(lugar.precio)} /mes · {lugar.zona}
          </p>
          <div className="chips">
            {lugar.condiciones.map((c) => (
              <span key={c} className="chip">
                {c}
              </span>
            ))}
          </div>
        </section>
      )}

      <div className="section-title">
        <h2>Mis matches</h2>
        <span className="muted small num">{matches.length}</span>
      </div>
      {matches.length === 0 && <p className="muted">Aún no tienes matches. Ve a Explorar o a Match.</p>}
      {matches.map((m) => (
        <section key={m.persona.id} className="card">
          <div className="match-top">
            <div className="avatar sm persona-av">
              <Persona p={m.persona} size={42} />
            </div>
            <div className="who">
              <h3>{m.persona.alias}</h3>
              <p className="muted small" style={{ margin: 0 }}>
                {m.total}% compatibles
              </p>
            </div>
          </div>
          <div className="acciones">
            <button onClick={() => crearHogar(m.persona.id)}>
              <Home size={18} /> Crear hogar
            </button>
          </div>
          <button className="link" onClick={() => setPactoCon(m.persona.id)}>
            <FileSignature size={15} /> Ver pacto de convivencia sugerido
          </button>
        </section>
      ))}

      {pendientes.length > 0 && (
        <>
          <div className="section-title">
            <h2>Esperando respuesta</h2>
            <span className="muted small num">{pendientes.length}</span>
          </div>
          {pendientes.map((m) => (
            <section key={m.persona.id} className="card match-top">
              <div className="avatar sm persona-av">
                <Persona p={m.persona} size={42} />
              </div>
              <div className="who">
                <h3>{m.persona.alias}</h3>
                <p className="muted small" style={{ margin: 0 }}>
                  Le interesaste · {m.total}% compatibles
                </p>
              </div>
            </section>
          ))}
        </>
      )}

      <button
        className="link"
        onClick={() => {
          localStorage.removeItem(PERFIL_KEY);
          location.hash = "#/explorar";
          location.reload();
        }}
      >
        <LogOut size={15} /> Salir y crear otro perfil
      </button>
    </div>
  );
}
