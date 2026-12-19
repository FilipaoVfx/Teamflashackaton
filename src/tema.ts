export type Tema = "aura" | "noche";
const KEY = "roomies-tema";

export function temaInicial(): Tema {
  const q = new URLSearchParams(location.search).get("tema") ?? new URLSearchParams(location.hash.split("?")[1]).get("tema");
  if (q === "aura" || q === "noche") return q;
  return (localStorage.getItem(KEY) as Tema) || "noche";
}

export function aplicarTema(t: Tema) {
  document.documentElement.dataset.tema = t;
  localStorage.setItem(KEY, t);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "noche" ? "#09090c" : "#f5f3fb");
}
