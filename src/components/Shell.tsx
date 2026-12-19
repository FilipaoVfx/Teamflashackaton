import { Heart, Home, Moon, Sun } from "lucide-react";
import type { ReactNode } from "react";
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
  return (
    <div className="app">
      <header className="appbar">
        <div className="brand">
          <span className="brand-mark">
            <Heart size={16} strokeWidth={2.6} />
          </span>
          Roomies
        </div>
        <button className="icon-btn" aria-label="Cambiar tema" onClick={() => onTema(tema === "aura" ? "noche" : "aura")}>
          {tema === "aura" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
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
