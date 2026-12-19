import { useEffect, useState } from "react";
import { api, HORARIO, ROL, pesos, type MatchPublico, type PerfilPublico } from "../api";
import MatchCard from "../components/MatchCard";
import PactoView from "../components/PactoView";

const KEY = "roomies-perfil-id";
const GUIA = [
  "¿Ofreces cuarto, buscas cuarto o quieres arrendar con alguien?",
  "¿Cuánto puedes pagar? ¿En qué barrio?",
  "¿Madrugas o eres nocturno? ¿Trabajas desde casa?",
  "Aseo, ruido, visitas, mascotas, fumar",
  "Tus hobbies, música y lo que más valoras en una persona",
];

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
    location.hash = `#/hogar/${h.id}`;
  }

  if (pactoCon && id) return <div className="mobile"><PactoView a={id} b={pactoCon} onClose={() => setPactoCon(null)} /></div>;

  if (!id || !yo)
    return (
      <div className="mobile">
        <h1>Roomies Cartago</h1>
        <p className="muted">Cuéntanos cómo vives. La IA arma tu perfil de convivencia y te muestra con quién sí podrías vivir, y por qué.</p>
        <input placeholder="Tu alias (ej. La madrugadora)" value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={40} />
        <textarea
          rows={7}
          placeholder="Habla o escribe libremente (usa el micrófono del teclado 🎤)"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <ul className="guia">
          {GUIA.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        <input placeholder="WhatsApp (opcional, solo se comparte si ambos aceptan)" value={contacto} onChange={(e) => setContacto(e.target.value)} inputMode="tel" />
        <button disabled={cargando || !alias || texto.length < 20} onClick={crear}>
          {cargando ? "Armando tu perfil con IA…" : "Encontrar roomies compatibles"}
        </button>
        {error && <p className="alert">{error}</p>}
        <p className="fine">Sin cédula ni datos sensibles. Tu contacto nunca se muestra sin doble aceptación.</p>
      </div>
    );

  return (
    <div className="mobile">
      <div className="perfil-yo">
        <h2>{yo.alias}</h2>
        <p className="resumen">{yo.resumen}</p>
        <div className="chips">
          <span className="chip">{ROL[yo.rol]}</span>
          <span className="chip">{HORARIO[yo.horario]}</span>
          {yo.presupuestoMax && <span className="chip">hasta {pesos(yo.presupuestoMax)}</span>}
          <span className="chip">aseo {yo.aseo}/5</span>
          <span className="chip">ruido {yo.ruido}/5</span>
          <span className="chip">visitas {yo.visitas}/5</span>
          {[...new Set([...yo.hobbies, ...yo.gustos])].map((h) => (
            <span key={h} className="chip soft">
              {h}
            </span>
          ))}
        </div>
        {hogares.map((h) => (
          <a key={h.id} className="btn hogar-link" href={`#/hogar/${h.id}`}>
            🏠 {h.nombre}
          </a>
        ))}
        {yo.faltantes.length > 0 && <p className="muted small">Para afinar tus matches cuéntanos también: {yo.faltantes.join(", ")}.</p>}
      </div>

      <h2>Tus compatibles ({matches.length})</h2>
      {matches.length === 0 && <p className="muted">Aún no hay personas compatibles. Vuelve en un rato.</p>}
      {matches.map((m) => (
        <MatchCard key={m.otro.id} {...m}>
          {m.mutuo ? (
            <div className="acciones">
              <span className="mutuo">🎉 ¡Match! Ambos aceptaron</span>
              {m.contacto && (
                <a className="btn" href={`https://wa.me/57${m.contacto.replace(/^\+?57/, "")}`} target="_blank" rel="noreferrer">
                  WhatsApp
                </a>
              )}
              <button onClick={() => setPactoCon(m.otro.id)}>Ver pacto de convivencia</button>
              <button className="ghost" onClick={() => crearHogar(m.otro.id)}>
                🏠 Crear nuestro hogar
              </button>
            </div>
          ) : m.miLike === true ? (
            <p className="muted small">Esperando que {m.otro.alias} también acepte…</p>
          ) : m.miLike === false ? (
            <p className="muted small">Pasaste.</p>
          ) : (
            <div className="acciones">
              <button className="ghost" onClick={() => votar(m.otro.id, false)}>
                Paso
              </button>
              <button onClick={() => votar(m.otro.id, true)}>Me interesa</button>
            </div>
          )}
        </MatchCard>
      ))}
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
