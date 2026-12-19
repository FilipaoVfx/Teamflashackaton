import { Home, PartyPopper } from "lucide-react";
import { api, type FeedItem } from "../api";
import { Persona } from "./Tarjetas";

/** Confirmación del match y creación del hogar compartido. */
export default function MatchOverlay({ item, miId, onClose }: { item: FeedItem; miId: string; onClose: () => void }) {

  async function crearHogar() {
    const h = await api<{ id: string }>("/api/hogares", { miembros: [miId, item.persona.id] });
    localStorage.setItem("roomies-hogar-id", h.id);
    location.hash = `#/hogar/${h.id}`;
  }

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Es un match">
      <div className="overlay-body">
          <div className="match-hecho">
            <PartyPopper size={40} />
            <h1>¡Es un match!</h1>
            <p className="muted">Ambos dijeron que sí. {item.total}% compatibles.</p>
            <div className="dos-avatares">
              <div className="avatar">Tú</div>
              <div className="avatar persona-av">
                <Persona p={item.persona} size={76} />
              </div>
            </div>
            <button className="block" onClick={crearHogar}>
              <Home size={18} /> Crear nuestro hogar
            </button>
            <button className="link" onClick={onClose}>
              Seguir explorando
            </button>
          </div>
      </div>
    </div>
  );
}
