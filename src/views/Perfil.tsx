import { useEffect, useState } from "react";
import { ArrowRight, FileSignature, Home, Loader2, MessageCircle, PartyPopper, X } from "lucide-react";
import { api, HORARIO, ROL, pesos, type MatchPublico, type PerfilPublico } from "../api";
import MatchCard, { iniciales } from "../components/MatchCard";
import PactoView from "../components/PactoView";

const KEY = "roomies-perfil-id";
const PROMPTS = ["¿Ofreces o buscas cuarto?", "Presupuesto y barrio", "¿Madrugas o eres nocturno?", "Aseo, ruido, visitas", "Mascotas, fumar", "Hobbies y música", "Lo que más valoras"];

export default function Perfil() {
  const [id, setId] = useState<string | null>(() => localStorage.getItem(KEY));
  const [alias, setAlias] = useState("");
  const [contacto, setContacto] = useState("");
  const [texto, setTexto] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [yo, setYo] = useState<PerfilPublico | null>(null);
  const [matches, setMatches] = useState<MatchPublico[]>([]);
  const [pactoCon, setPactoCon] = useState<string | null>(null);
  const [hogares, setHogares] = useState<{ id: string; nombre: string }[]>([]);

  const cargarMatches = async (pid: string) => {
    try {
      const r = await api<{ yo: PerfilPublico; matches: MatchPublico[] }>(`/api/perfiles/${pid}/matches`);
      setYo(r.yo);
      setMatches(r.matches);
      setHogares(await api(`/api/perfiles/${pid}/hogares`));
    } catch {
      localStorage.removeItem(KEY);
      setId(null);
    }
  };

  useEffect(() => {
    if (id) cargarMatches(id);
  }, [id]);

  async function crear() {
    setCargando(true);
    setError("");
    try {
      const p = await api<PerfilPublico>("/api/perfiles", { alias, contacto, texto });
      localStorage.setItem(KEY, p.id);
      setId(p.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setCargando(false);
    }
  }

  async function votar(otro: string, valor: boolean) {
    await api("/api/likes", { de: id, a: otro, valor });
    if (id) cargarMatches(id);
  }

  async function crearHogar(otro: string) {
    const h = await api<{ id: string }>("/api/hogares", { miembros: [id, otro] });
    localStorage.setItem("roomies-hogar-id", h.id);
    location.hash = `#/hogar/${h.id}`;
  }

  if (pactoCon && id) return <PactoView a={id} b={pactoCon} onClose={() => setPactoCon(null)} />;

  if (!id || !yo)
    return (
      <div className="stack">
        <section className="hero">
          <span className="eyebrow">Cartago · Valle</span>
          <h1>Encuentra con quién sí puedes convivir.</h1>
          <p>Cuéntanos cómo vives. La IA arma tu perfil, te muestra a quién le encajas y por qué, y les deja un pacto listo antes de mudarse.</p>
        </section>
        <label className="field">
          Tu alias
          <input placeholder="Ej. La madrugadora" value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={40} />
        </label>
        <label className="field">
          Cómo vives y qué buscas
          <textarea rows={6} placeholder="Habla o escribe libremente. Usa el micrófono del teclado." value={texto} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <div className="prompts" aria-label="Ideas de qué contar">
          {PROMPTS.map((g) => (
            <span key={g}>{g}</span>
          ))}
        </div>
        <label className="field">
          WhatsApp (opcional)
          <input placeholder="Solo se comparte si ambos aceptan" value={contacto} onChange={(e) => setContacto(e.target.value)} inputMode="tel" />
        </label>
        {error && <p className="alert">{error}</p>}
        <button className="block" disabled={cargando || !alias || texto.length < 20} onClick={crear}>
          {cargando ? (
            <>
              <Loader2 size={18} className="spin" /> Armando tu perfil
            </>
          ) : (
            <>
              Ver mis compatibles <ArrowRight size={18} />
            </>
          )}
        </button>
        <p className="fine">Sin cédula ni datos sensibles. Tu contacto nunca se muestra sin doble aceptación.</p>
      </div>
    );

  return (
    <div className="stack">
      <section className="card yo">
        <div className="yo-head">
          <div className="avatar">{iniciales(yo.alias)}</div>
          <div>
            <span className="eyebrow">Tu perfil de convivencia</span>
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
        {yo.faltantes.length > 0 && <p className="fine">Para afinar tus matches cuéntanos también: {yo.faltantes.join(", ")}.</p>}
        {hogares.map((h) => (
          <a key={h.id} className="btn ghost" href={`#/hogar/${h.id}`} onClick={() => localStorage.setItem("roomies-hogar-id", h.id)}>
            <Home size={18} /> {h.nombre}
          </a>
        ))}
      </section>

      <div className="section-title">
        <h2>Tus compatibles</h2>
        <span className="muted small num">{matches.length}</span>
      </div>
      {matches.length === 0 && <p className="muted">Aún no hay personas compatibles. Vuelve en un rato.</p>}
      <div className="stagger">
        {matches.map((m) => (
          <MatchCard key={m.otro.id} {...m}>
            {m.mutuo ? (
              <div className="acciones">
                <span className="mutuo">
                  <PartyPopper size={18} /> ¡Match! Ambos aceptaron
                </span>
                <button onClick={() => setPactoCon(m.otro.id)}>
                  <FileSignature size={18} /> Ver pacto
                </button>
                <button className="ghost" onClick={() => crearHogar(m.otro.id)}>
                  <Home size={18} /> Crear hogar
                </button>
                {m.contacto && (
                  <a className="btn ghost" href={`https://wa.me/57${m.contacto.replace(/^\+?57/, "")}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={18} /> WhatsApp
                  </a>
                )}
              </div>
            ) : m.miLike === true ? (
              <p className="muted small">Esperando a que la otra persona también acepte…</p>
            ) : m.miLike === false ? (
              <p className="muted small">Pasaste.</p>
            ) : (
              <div className="acciones">
                <button className="ghost" onClick={() => votar(m.otro.id, false)}>
                  <X size={18} /> Paso
                </button>
                <button onClick={() => votar(m.otro.id, true)}>Me interesa</button>
              </div>
            )}
          </MatchCard>
        ))}
      </div>
      <button
        className="link"
        onClick={() => {
          localStorage.removeItem(KEY);
          setId(null);
          setYo(null);
        }}
      >
        Crear otro perfil
      </button>
    </div>
  );
}
