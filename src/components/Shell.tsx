import { Download, Heart, Home, Moon, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { Tema } from "../tema";

interface Props {
  tema: Tema;
  onTema: (t: Tema) => void;
  activo: "roomies" | "hogar";
  children: ReactNode;
}

/** Estructura de la app móvil: barra superior y navegación inferior flotante al alcance del pulgar. */
export default function Shell({ tema, onTema, activo, children }: Props) {
  const hogar = localStorage.getItem("roomies-hogar-id") ?? "hogar-demo";
  // Instalación de la PWA (Chrome/Android muestran el aviso nativo; en iPhone: Compartir → Agregar a inicio).
  const [instalar, setInstalar] = useState<(Event & { prompt: () => Promise<void> }) | null>(null);
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setInstalar(e as Event & { prompt: () => Promise<void> });
    };
    addEventListener("beforeinstallprompt", on);
    return () => removeEventListener("beforeinstallprompt", on);
  }, []);
  return (
    <div className="app">
      <header className="appbar">
        <div className="brand">
          <span className="brand-mark">
            <Heart size={16} strokeWidth={2.6} />
          </span>
          Roomies
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          {instalar && (
            <button
              className="icon-btn"
              aria-label="Instalar la app"
              onClick={async () => {
                await instalar.prompt();
                setInstalar(null);
              }}
            >
              <Download size={18} />
            </button>
          )}
          <button className="icon-btn" aria-label="Cambiar tema" onClick={() => onTema(tema === "aura" ? "noche" : "aura")}>
          {tema === "aura" ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
      </header>
      {children}
      <nav className="tabbar" aria-label="Navegación principal">
        <a href="#/perfil" className={activo === "roomies" ? "on" : ""}>
          <Heart size={18} /> Roomies
        </a>
        <a href={`#/hogar/${hogar}`} className={activo === "hogar" ? "on" : ""}>
          <Home size={18} /> Hogar
        </a>
      </nav>
    </div>
  );
}
