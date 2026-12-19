import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import Perfil from "./views/Perfil";
import Tablero from "./views/Tablero";
import Hogar from "./views/Hogar";

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  if (hash.startsWith("#/hogar/")) return <Hogar id={hash.slice("#/hogar/".length)} />;
  return hash.startsWith("#/perfil") ? <Perfil /> : <Tablero />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
