import { useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Dices, Home, Loader2, Search, X } from "lucide-react";
import { api, PERFIL_KEY, type PerfilPublico } from "../api";
import { aliasAleatorio, fotosEjemplo, textoHogarPersona, textoLugar, textoRoomie } from "../aleatorio";

async function reducir(file: File, max = 1400): Promise<string> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

const PROMPTS = ["Presupuesto y barrio", "¿Madrugas o eres nocturno?", "Aseo, ruido, visitas", "Mascotas, fumar", "Hobbies y música", "Lo que más valoras"];

/** Primer paso: elegir modo. Modo Hogar publica su lugar (fotos + descripción) y la IA arma el anuncio. */
export default function Bienvenida() {
  const [modo, setModo] = useState<"hogar" | "roomie" | null>(null);
  const [alias, setAlias] = useState("");
  const [texto, setTexto] = useState("");
  const [lugarTexto, setLugarTexto] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [contacto, setContacto] = useState("");
  const [fotoPerfil, setFotoPerfil] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  if (!modo)
    return (
      <div className="stack">
        <section className="hero hero-inicio">
          <span className="eyebrow">Encuentra tu lugar</span>
          <h1>Tu próximo<br /><em>roomie.</em></h1>
          <p>Encuentra con quién compartir casa.</p>
        </section>
        <button className="modo-card modo-card-featured" onClick={() => setModo("roomie")}>
          <img className="modo-photo" src="/demo-lugares/centro-sala.jpg" alt="" />
          <Search size={28} />
          <span>
            <b>Modo Roomie</b>
            <small>Busco un lugar donde vivir</small>
          </span>
          <ArrowRight size={20} />
        </button>
        <button className="modo-card" onClick={() => setModo("hogar")}>
          <Home size={28} />
          <span>
            <b>Modo Hogar</b>
            <small>Tengo el lugar y busco con quién compartirlo</small>
          </span>
          <ArrowRight size={20} />
        </button>
      </div>
    );

  async function agregarFotos(files: FileList) {
    const nuevas = await Promise.all([...files].slice(0, 4 - fotos.length).map((f) => reducir(f)));
    setFotos((x) => [...x, ...nuevas].slice(0, 4));
  }

  async function crear() {
    setCargando(true);
    setError("");
    try {
      const p = await api<PerfilPublico>("/api/perfiles", { alias, texto, contacto, modo, lugarTexto, fotos, fotoPerfil });
      localStorage.setItem(PERFIL_KEY, p.id);
      location.hash = "#/explorar";
      location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setCargando(false);
    }
  }

  async function llenar() {
    setAlias(aliasAleatorio());
    if (modo === "hogar") {
      setTexto(textoHogarPersona());
      setLugarTexto(textoLugar());
      setFotos(await fotosEjemplo(2));
    } else setTexto(textoRoomie());
  }

  const listo = alias && texto.length >= 20 && (modo === "roomie" || lugarTexto.length >= 15 || fotos.length > 0);

  return (
    <div className="stack">
      <div className="row-field" style={{ margin: 0 }}>
        <button className="link" onClick={() => setModo(null)}>
          <ArrowLeft size={16} /> Cambiar modo
        </button>
        <button className="ghost relleno" onClick={llenar}>
          <Dices size={18} /> Llenar con ejemplo
        </button>
      </div>
      <section className="hero" style={{ paddingTop: 0 }}>
        <span className="eyebrow">{modo === "hogar" ? "Modo Hogar" : "Modo Roomie"}</span>
        <h1>{modo === "hogar" ? "Muestra tu lugar" : "Cuéntanos cómo vives"}</h1>
      </section>

      {modo === "hogar" && (
        <>
          <div className="fotos-grid">
            {fotos.map((f, i) => (
              <div key={i} className="foto-mini" style={{ backgroundImage: `url(${f})` }}>
                <button className="icon-btn" aria-label="Quitar foto" onClick={() => setFotos((x) => x.filter((_, j) => j !== i))}>
                  <X size={16} />
                </button>
              </div>
            ))}
            {fotos.length < 4 && (
              <label className="foto-mini agregar">
                <Camera size={24} />
                <small>Fotos del lugar</small>
                <input type="file" accept="image/*" multiple onChange={(e) => e.target.files && agregarFotos(e.target.files)} />
              </label>
            )}
          </div>
          <label className="field">
            Cómo es el lugar
            <textarea
              rows={4}
              placeholder="Precio, barrio, si tiene baño propio, servicios incluidos, aire o ventilador, reglas… y lo que tú aportas (muebles, internet, nevera)."
              value={lugarTexto}
              onChange={(e) => setLugarTexto(e.target.value)}
            />
          </label>
        </>
      )}

      <div className="perfil-foto-row">
        <label className="foto-perfil" aria-label="Foto de perfil (opcional)">
          {fotoPerfil ? <img src={fotoPerfil} alt="" /> : <Camera size={22} />}
          <input type="file" accept="image/*" capture="user" onChange={async (e) => e.target.files?.[0] && setFotoPerfil(await reducir(e.target.files[0], 600))} />
        </label>
        <span className="muted small">Tu foto (opcional). Si no subes una, te creamos un avatar ilustrado.</span>
      </div>
      <label className="field">
        Tu alias
        <input placeholder="Ej. La madrugadora" value={alias} onChange={(e) => setAlias(e.target.value)} maxLength={40} />
      </label>
      <label className="field">
        {modo === "hogar" ? "Cómo vives tú y a quién buscas" : "Cómo vives y qué buscas"}
        <textarea rows={5} placeholder="Habla o escribe libremente. Usa el micrófono del teclado." value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      <div className="prompts">
        {PROMPTS.map((g) => (
          <span key={g}>{g}</span>
        ))}
      </div>
      <label className="field">
        WhatsApp (opcional)
        <input placeholder="Solo se comparte si ambos aceptan" value={contacto} onChange={(e) => setContacto(e.target.value)} inputMode="tel" />
      </label>
      {error && <p className="alert">{error}</p>}
      <button className="block" disabled={cargando || !listo} onClick={crear}>
        {cargando ? (
          <>
            <Loader2 size={18} className="spin" /> {modo === "hogar" ? "Armando tu anuncio" : "Armando tu perfil"}
          </>
        ) : (
          <>
            {modo === "hogar" ? "Publicar y ver roomies" : "Ver lugares para mí"} <ArrowRight size={18} />
          </>
        )}
      </button>
      <p className="fine">Sin cédula ni datos sensibles. Tu contacto nunca se muestra sin doble aceptación.</p>
    </div>
  );
}
