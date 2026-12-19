import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import Perfil from "./views/Perfil";
import Tablero from "./views/Tablero";
import Hogar from "./views/Hogar";
import Explorar from "./views/Explorar";
import Match from "./views/Match";
import Shell, { type Pestana } from "./components/Shell";
import { aplicarTema, temaInicial, type Tema } from "./tema";

function App() {
  const [hash, setHash] = useState(location.hash);
  const [tema, setTema] = useState<Tema>(temaInicial);
  useEffect(() => aplicarTema(tema), [tema]);
  useEffect(() => {
    const on = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  const ruta = hash.split("?")[0];
  // "/" sin hash = tablero en vivo para la pantalla grande del auditorio.
  if (!ruta || ruta === "#/" || ruta === "#/tablero") return <Tablero tema={tema} onTema={setTema} />;

  let activo: Pestana = "explorar";
  let vista = <Explorar />;
  if (ruta.startsWith("#/hogar/")) {
    activo = "hogar";
    vista = <Hogar id={ruta.slice("#/hogar/".length)} />;
  } else if (ruta.startsWith("#/match")) {
    activo = "match";
    vista = <Match />;
  } else if (ruta.startsWith("#/perfil")) {
    activo = "perfil";
    vista = <Perfil />;
  }
  return (
    <Shell tema={tema} onTema={setTema} activo={activo}>
      {vista}
    </Shell>
  );
}

// PWA: service worker para instalación y funcionamiento sin conexión.
if ("serviceWorker" in navigator) {
  addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
