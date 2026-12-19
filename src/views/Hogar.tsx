import { useEffect, useState } from "react";
import { api, pesos, type PerfilPublico } from "../api";
import type { Gasto, Hogar as HogarT, Pago } from "../../server/hogar";
import type { Factura } from "../../server/factura";

interface Estado extends HogarT {
  miembrosInfo: PerfilPublico[];
  gastos: Gasto[];
  pagos: Pago[];
  saldo: Record<string, number>;
  transferencias: { de: string; a: string; monto: number }[];
}
interface Recargo {
  limite: number;
  excedente: number;
  factor: number;
  valorKwh: number;
  recargo: number;
  yaCobrado: boolean;
  pctSobrePromedio: number;
}
interface Lectura {
  factura: Factura;
  recargo: Recargo | null;
  partes: Record<string, number>;
}

const ICONO: Record<string, string> = { energia: "⚡", agua: "💧", gas: "🔥", internet: "📶", arriendo: "🏠", administracion: "🏢", mercado: "🛒", otro: "🧾" };

async function reducir(file: File, max = 1600): Promise<string> {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85);
}

export default function Hogar({ id }: { id: string }) {
  const [h, setH] = useState<Estado | null>(null);
  const [yo, setYo] = useState<string>(() => localStorage.getItem("roomies-perfil-id") ?? "");
  const [leyendo, setLeyendo] = useState(false);
  const [lectura, setLectura] = useState<Lectura | null>(null);
  const [pagadoPor, setPagadoPor] = useState("");
  const [loAsume, setLoAsume] = useState("todos");
  const [error, setError] = useState("");
  const [manual, setManual] = useState({ concepto: "", monto: "" });

  const cargar = () =>
    api<Estado>(`/api/hogares/${id}`)
      .then((x) => {
        setH(x);
        if (!x.miembros.includes(yo)) setYo(x.miembros[0]);
      })
      .catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!h) return <div className="mobile">{error ? <p className="alert">{error}</p> : <p className="muted">Cargando el hogar…</p>}</div>;

  const nombre = (pid: string) => h.miembrosInfo.find((m) => m.id === pid)?.alias.replace(" (DEMO)", "") ?? "?";

  async function subirFactura(file: File) {
    setLeyendo(true);
    setError("");
    setLectura(null);
    try {
      const r = await api<Lectura>(`/api/hogares/${id}/factura`, { foto: await reducir(file) });
      setLectura(r);
      setPagadoPor(yo);
      setLoAsume("todos");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLeyendo(false);
    }
  }

  async function guardarFactura() {
    if (!lectura) return;
    const f = lectura.factura;
    await api(`/api/hogares/${id}/gastos`, {
      concepto: `${f.tipo[0].toUpperCase()}${f.tipo.slice(1)} ${f.periodo ?? ""}`.trim(),
      categoria: f.tipo,
      monto: f.monto,
      pagadoPor,
      fechaLimite: f.fechaLimite,
      recargo: lectura.recargo && lectura.recargo.recargo > 0 ? { monto: lectura.recargo.recargo, loAsume, excedente: lectura.recargo.excedente, pctSobrePromedio: lectura.recargo.pctSobrePromedio } : null,
    });
    setLectura(null);
    cargar();
  }

  async function guardarManual() {
    await api(`/api/hogares/${id}/gastos`, { concepto: manual.concepto, categoria: "otro", monto: Number(manual.monto), pagadoPor: yo });
    setManual({ concepto: "", monto: "" });
    cargar();
  }

  async function pagar(de: string, a: string, monto: number) {
    await api(`/api/hogares/${id}/pagos`, { de, a, monto });
    cargar();
  }

  // Vista previa del reparto con el recargo asignado
  const preview = (() => {
    if (!lectura) return null;
    const r = lectura.recargo?.recargo ?? 0;
    if (!r || loAsume === "todos") return lectura.partes;
    const base = lectura.factura.monto - r;
    const out: Record<string, number> = {};
    let acc = 0;
    h.miembros.forEach((m, i) => {
      const v = i === h.miembros.length - 1 ? base - acc : Math.round((base * h.reparto[m]) / 100);
      out[m] = v + (m === loAsume ? r : 0);
      acc += v;
    });
    return out;
  })();

  return (
    <div className="mobile">
      <div className="perfil-yo">
        <span className="tag">Hogar</span>
        <h2>{h.nombre}</h2>
        <p className="muted small">
          {h.miembros.map((m) => `${nombre(m)} ${h.reparto[m]}%`).join(" · ")} · La app no mueve tu plata: lleva las cuentas claras.
        </p>
        <label className="small">
          Viendo como:{" "}
          <select value={yo} onChange={(e) => setYo(e.target.value)}>
            {h.miembros.map((m) => (
              <option key={m} value={m}>
                {nombre(m)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Saldos */}
      <h2>Cuentas claras</h2>
      <div className="saldos">
        {h.miembros.map((m) => (
          <div key={m} className={`saldo ${h.saldo[m] >= 0 ? "pos" : "neg"}`}>
            <b>{nombre(m)}</b>
            <span>{h.saldo[m] >= 0 ? `le deben ${pesos(Math.round(h.saldo[m]))}` : `debe ${pesos(Math.round(-h.saldo[m]))}`}</span>
          </div>
        ))}
      </div>
      {h.transferencias.length === 0 && <p className="muted small">Todos a paz y salvo. 🎉</p>}
      {h.transferencias.map((t) => (
        <div key={t.de + t.a} className="card trans">
          <span>
            <b>{nombre(t.de)}</b> le transfiere <b>{pesos(t.monto)}</b> a <b>{nombre(t.a)}</b>
          </span>
          {t.de === yo && <button onClick={() => pagar(t.de, t.a, t.monto)}>Ya pagué</button>}
        </div>
      ))}

      {/* Factura por foto */}
      <h2>📸 Subir recibo</h2>
      <label className="photo">
        <span>{leyendo ? "Leyendo el recibo con IA…" : "Toma una foto del recibo (energía, agua, gas, internet…)"}</span>
        <input type="file" accept="image/*" capture="environment" disabled={leyendo} onChange={(e) => e.target.files?.[0] && subirFactura(e.target.files[0])} />
      </label>
      {error && <p className="alert">{error}</p>}

      {lectura && (
        <div className="card">
          <h3>
            {ICONO[lectura.factura.tipo]} {lectura.factura.empresa ?? lectura.factura.tipo} · {lectura.factura.periodo}
          </h3>
          <p className="big">{pesos(lectura.factura.monto)}</p>
          <p className="muted small">
            Vence: {lectura.factura.fechaLimite ?? "—"}
            {lectura.factura.consumo ? ` · consumo ${lectura.factura.consumo} ${lectura.factura.unidad ?? ""}` : ""}
            {lectura.factura.consumoPromedio ? ` · promedio ${lectura.factura.consumoPromedio}` : ""}
          </p>

          {lectura.recargo && lectura.recargo.excedente > 0 && (
            <div className="alerta-recargo">
              <b>⚠️ Recargo de energía en Cartago</b>
              <p>
                Consumieron el <b>{lectura.recargo.pctSobrePromedio}%</b> de su promedio. Los <b>{lectura.recargo.excedente} kWh</b> por encima de{" "}
                {lectura.recargo.limite} kWh (110 %) se cobran ×{lectura.recargo.factor}: <b>≈ {pesos(lectura.recargo.recargo)}</b>
                {lectura.recargo.yaCobrado ? " (ya aparece en el recibo)" : " estimado"}.
              </p>
              <label className="small">
                ¿Quién asume el recargo?{" "}
                <select value={loAsume} onChange={(e) => setLoAsume(e.target.value)}>
                  <option value="todos">Todos según el reparto</option>
                  {h.miembros.map((m) => (
                    <option key={m} value={m}>
                      {nombre(m)} (por su consumo extra)
                    </option>
                  ))}
                </select>
              </label>
              <p className="fine">Si alguien del hogar está en el RUD como damnificado del sismo, el hogar podría estar exento: verifíquenlo con la empresa de energía.</p>
            </div>
          )}
          {lectura.recargo && lectura.recargo.excedente === 0 && <p className="ok small">✓ Por debajo del 110 % del promedio: sin recargo.</p>}

          <label className="small">
            ¿Quién lo pagó?{" "}
            <select value={pagadoPor} onChange={(e) => setPagadoPor(e.target.value)}>
              {h.miembros.map((m) => (
                <option key={m} value={m}>
                  {nombre(m)}
                </option>
              ))}
            </select>
          </label>
          <ul className="razones">
            {preview &&
              h.miembros.map((m) => (
                <li key={m}>
                  {nombre(m)}: <b>{pesos(preview[m])}</b>
                </li>
              ))}
          </ul>
          <button onClick={guardarFactura}>Guardar en el libro del hogar</button>
        </div>
      )}

      {/* Gasto manual */}
      <details>
        <summary className="small">+ Agregar gasto sin recibo (mercado, aseo…)</summary>
        <div className="manual">
          <input placeholder="Concepto" value={manual.concepto} onChange={(e) => setManual({ ...manual, concepto: e.target.value })} />
          <input placeholder="Monto" inputMode="numeric" value={manual.monto} onChange={(e) => setManual({ ...manual, monto: e.target.value.replace(/\D/g, "") })} />
          <button disabled={!manual.concepto || !manual.monto} onClick={guardarManual}>
            Agregar (lo pagó {nombre(yo)})
          </button>
        </div>
      </details>

      {/* Libro */}
      <h2>📒 Libro del hogar</h2>
      {h.gastos.map((g) => (
        <div key={g.id} className="linea">
          <span>
            {ICONO[g.categoria] ?? "🧾"} {g.concepto}
            <br />
            <span className="muted small">
              pagó {nombre(g.pagadoPor)} · {g.fecha}
              {g.recargo ? ` · recargo ${pesos(g.recargo.monto)} → ${g.recargo.loAsume === "todos" ? "todos" : nombre(g.recargo.loAsume)}` : ""}
            </span>
          </span>
          <b>{pesos(g.monto)}</b>
        </div>
      ))}
      {h.pagos.map((p) => (
        <div key={p.id} className="linea pago">
          <span>
            ↔ {nombre(p.de)} pagó a {nombre(p.a)}
            <br />
            <span className="muted small">
              {p.fecha} · {p.aTiempo ? "a tiempo ✓" : "con atraso"}
            </span>
          </span>
          <b>{pesos(p.monto)}</b>
        </div>
      ))}
      <a className="link small" href="#/perfil">
        ← Volver a mis roomies
      </a>
    </div>
  );
}
