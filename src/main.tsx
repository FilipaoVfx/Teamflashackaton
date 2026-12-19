import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import Perfil from "./views/Perfil";
import Tablero from "./views/Tablero";
import Hogar from "./views/Hogar";
import Shell from "./components/Shell";
import { aplicarTema, temaInicial, type Tema } from "./tema";

function App() {
  const [hash, setHash] = useState(location.hash);
  const [tema, setTema] = useState<Tema>(temaInicial);
  useEffect(() => aplicarTema(tema), [tema]);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  const ruta = hash.split("?")[0];
  if (ruta.startsWith("#/hogar/"))
    return (
      <Shell tema={tema} onTema={setTema} activo="hogar">
        <Hogar id={ruta.slice("#/hogar/".length)} />
      </Shell>
    );
  if (ruta.startsWith("#/perfil"))
    return (
      <Shell tema={tema} onTema={setTema} activo="roomies">
        <Perfil />
      </Shell>
    );
  return <Tablero tema={tema} onTema={setTema} />;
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
