import { useEffect, useState } from "react";
import {
  ArrowLeftRight, Building2, Camera, Check, Dices, Flame, Home, Loader2, Plus, Receipt, ShoppingCart, Wifi, Zap, Droplet, AlertTriangle,
} from "lucide-react";
import { api, pesos, type PerfilPublico } from "../api";
import { gastoAleatorio } from "../aleatorio";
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

const ICONO: Record<string, typeof Zap> = { energia: Zap, agua: Droplet, gas: Flame, internet: Wifi, arriendo: Home, administracion: Building2, mercado: ShoppingCart, otro: Receipt };
const TIPO: Record<string, string> = { energia: "Energía", agua: "Agua", gas: "Gas", internet: "Internet", arriendo: "Arriendo", administracion: "Administración", mercado: "Mercado", otro: "Gasto" };

/** Vencimiento de un gasto, con el mismo criterio de fecha UTC que usa el servidor. */
function vencimiento(fechaLimite: string | null): { texto: string; tono: "vencido" | "pronto" | "" } | null {
  if (!fechaLimite) return null;
  const hoy = new Date().toISOString().slice(0, 10);
  const dias = Math.round((Date.parse(`${fechaLimite}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86400000);
  if (Number.isNaN(dias)) return null;
  if (dias < 0) return { texto: dias === -1 ? "venció ayer" : `venció hace ${-dias} días`, tono: "vencido" };
  if (dias === 0) return { texto: "vence hoy", tono: "pronto" };
  if (dias === 1) return { texto: "vence mañana", tono: "pronto" };
  return { texto: `vence en ${dias} días`, tono: dias <= 3 ? "pronto" : "" };
}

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
        localStorage.setItem("roomies-hogar-id", id);
        setYo((y) => (x.miembros.includes(y) ? y : x.miembros[0]));
      })
      .catch((e) => setError(e.message));
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!h) return error ? <p className="alert">{error}</p> : <p className="muted">Cargando el hogar…</p>;

  const nombre = (pid: string) => h.miembrosInfo.find((m) => m.id === pid)?.alias.replace(" (DEMO)", "") ?? "?";
  const miSaldo = Math.round(h.saldo[yo] ?? 0);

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
    // Solo se reparte un recargo que YA viene cobrado en el recibo.
    // Si es una estimación, se muestra como proyección y no infla el gasto.
    const rec = lectura.recargo;
    const cobrado = rec?.yaCobrado && rec.recargo > 0 ? rec : null;
    await api(`/api/hogares/${id}/gastos`, {
      concepto: `${TIPO[f.tipo]} ${f.periodo ?? ""}`.trim(),
      categoria: f.tipo,
      monto: f.monto,
      pagadoPor,
      fechaLimite: f.fechaLimite,
      recargo: cobrado ? { monto: cobrado.recargo, loAsume, excedente: cobrado.excedente, pctSobrePromedio: cobrado.pctSobrePromedio } : null,
    });
    setLectura(null);
    cargar();
  }

  async function guardarManual() {
    await api(`/api/hogares/${id}/gastos`, { concepto: manual.concepto, categoria: "mercado", monto: Number(manual.monto), pagadoPor: yo });
    setManual({ concepto: "", monto: "" });
    cargar();
  }

  async function pagar(de: string, a: string, monto: number) {
    await api(`/api/hogares/${id}/pagos`, { de, a, monto });
    cargar();
  }

  const preview = (() => {
    if (!lectura) return null;
    const r = lectura.recargo?.yaCobrado ? lectura.recargo.recargo : 0;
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

  const rec = lectura?.recargo;
  const f = lectura?.factura;

  return (
    <div className="stack">
      {/* Saldo personal */}
      <section className={`card balance ${miSaldo >= 0 ? "pos" : "neg"}`}>
        <span className="eyebrow">{h.nombre}</span>
        <p className="muted small" style={{ margin: "0.6rem 0 0" }}>
          {miSaldo === 0 ? "Estás a paz y salvo" : miSaldo > 0 ? "Te deben" : "Debes"}
        </p>
        <p className="big num">{pesos(Math.abs(miSaldo)) === "—" ? "$0" : pesos(Math.abs(miSaldo))}</p>
        <div className="row-field" style={{ margin: "0.3rem 0 0" }}>
          <span>Viendo como</span>
          <select value={yo} onChange={(e) => setYo(e.target.value)}>
            {h.miembros.map((m) => (
              <option key={m} value={m}>
                {nombre(m)}
              </option>
            ))}
          </select>
        </div>
        <div className="miembros">
          {h.miembros.map((m) => (
            <div key={m} className="miembro">
              <b>{nombre(m)}</b>
              <span className={`num ${h.saldo[m] >= 0 ? "pos" : "neg"}`}>
                {h.saldo[m] >= 0 ? "+" : "−"}
                {pesos(Math.round(Math.abs(h.saldo[m]))).replace("—", "$0")}
              </span>
              <div className="fine">{h.reparto[m]}% del hogar</div>
            </div>
          ))}
        </div>
      </section>

      {h.transferencias.map((t) => (
        <section key={t.de + t.a} className="card trans">
          <p>
            <b>{nombre(t.de)}</b> le transfiere <b className="num">{pesos(t.monto)}</b> a <b>{nombre(t.a)}</b>
          </p>
          {t.de === yo ? (
            <button onClick={() => pagar(t.de, t.a, t.monto)}>
              <Check size={18} /> Ya pagué
            </button>
          ) : (
            <ArrowLeftRight size={20} className="muted" />
          )}
        </section>
      ))}

      {/* Factura por foto */}
      <div className="section-title">
        <h2>Recibos</h2>
      </div>
      <label className="drop">
        {leyendo ? <Loader2 size={26} className="spin" /> : <Camera size={26} />}
        {leyendo ? "Leyendo el recibo…" : "Fotografía un recibo"}
        <small>Energía, agua, gas, internet. La IA lo lee y lo reparte.</small>
        <input type="file" accept="image/*" capture="environment" disabled={leyendo} onChange={(e) => e.target.files?.[0] && subirFactura(e.target.files[0])} />
      </label>
      <button
        className="ghost relleno"
        disabled={leyendo}
        onClick={async () => {
          const blob = await fetch("/demo/factura-energia-demo.jpg").then((x) => x.blob());
          subirFactura(new File([blob], "factura-demo.jpg", { type: "image/jpeg" }));
        }}
      >
        <Dices size={18} /> Usar recibo de ejemplo
      </button>
      {error && <p className="alert">{error}</p>}

      {lectura && f && (
        <section className="card">
          <span className="tag">
            {(() => {
              const I = ICONO[f.tipo] ?? Receipt;
              return <I size={13} />;
            })()}{" "}
            {TIPO[f.tipo]} · {f.periodo}
          </span>
          <p className="factura-total num">{pesos(f.monto)}</p>
          <p className="muted small" style={{ margin: 0 }}>
            {f.empresa} · vence {f.fechaLimite ?? "—"}
          </p>

          {rec && rec.excedente > 0 && (
            <div className="recargo">
              <div className="recargo-head">
                <AlertTriangle size={18} /> Recargo por consumo en Cartago
              </div>
              <div className="meter" role="img" aria-label={`Consumo al ${rec.pctSobrePromedio}% del promedio`}>
                <i style={{ width: `${Math.min(100, (rec.pctSobrePromedio / 160) * 100)}%` }} />
                <em style={{ left: `${(110 / 160) * 100}%` }} data-l="límite 110 %" />
              </div>
              <p>
                Consumieron <b>{f.consumo} kWh</b>, el <b>{rec.pctSobrePromedio}%</b> de su promedio ({f.consumoPromedio} kWh). Los <b>{rec.excedente} kWh</b> por
                encima del límite se cobran ×{rec.factor}: <b className="num">≈ {pesos(rec.recargo)}</b>
                {rec.yaCobrado ? " (ya en el recibo)" : " estimado"}.
              </p>
              {rec.yaCobrado ? (
                <div className="row-field">
                  <span>¿Quién asume el recargo?</span>
                  <select value={loAsume} onChange={(e) => setLoAsume(e.target.value)}>
                    <option value="todos">Todos, según el reparto</option>
                    {h.miembros.map((m) => (
                      <option key={m} value={m}>
                        {nombre(m)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <p className="fine">Proyección: este recibo todavía no trae el recargo. No se suma al gasto; si aparece en el próximo, se repartirá según el pacto.</p>
              )}
              <p className="fine">Si alguien del hogar está en el RUD como damnificado del sismo, el hogar podría estar exento. Verifíquenlo con la empresa de energía.</p>
            </div>
          )}
          {rec && rec.excedente === 0 && (
            <p className="small" style={{ color: "var(--pos)", display: "flex", gap: 6, alignItems: "center" }}>
              <Check size={16} /> Bajo el 110 % del promedio: sin recargo.
            </p>
          )}

          <div className="row-field">
            <span>¿Quién lo pagó?</span>
            <select value={pagadoPor} onChange={(e) => setPagadoPor(e.target.value)}>
              {h.miembros.map((m) => (
                <option key={m} value={m}>
                  {nombre(m)}
                </option>
              ))}
            </select>
          </div>
          <div className="split">
            {preview &&
              h.miembros.map((m) => (
                <div key={m}>
                  <span>{nombre(m)}</span>
                  <b className="num">{pesos(preview[m])}</b>
                </div>
              ))}
          </div>
          <button className="block" onClick={guardarFactura}>
            Guardar en el libro del hogar
          </button>
        </section>
      )}

      <details className="more">
        <summary>
          <Plus size={15} style={{ verticalAlign: "-2px" }} /> Gasto sin recibo (mercado, aseo…)
        </summary>
        <div className="manual">
          <button className="ghost relleno" onClick={() => setManual(gastoAleatorio())}>
            <Dices size={18} /> Llenar con ejemplo
          </button>
          <input placeholder="Concepto" value={manual.concepto} onChange={(e) => setManual({ ...manual, concepto: e.target.value })} />
          <input placeholder="Monto" inputMode="numeric" value={manual.monto} onChange={(e) => setManual({ ...manual, monto: e.target.value.replace(/\D/g, "") })} />
          <button disabled={!manual.concepto || !manual.monto} onClick={guardarManual}>
            Agregar · lo pagó {nombre(yo)}
          </button>
        </div>
      </details>

      {/* Libro */}
      <div className="section-title">
        <h2>Libro del hogar</h2>
      </div>
      <section className="card ledger">
        {h.gastos.map((g) => {
          const I = ICONO[g.categoria] ?? Receipt;
          return (
            <div key={g.id} className="linea">
              <span className="ico">
                <I size={18} />
              </span>
              <div className="txt">
                {g.concepto}
                <span>
                  Pagó {nombre(g.pagadoPor)} · {g.fecha}
                  {(() => {
                    const v = vencimiento(g.fechaLimite);
                    return v ? (
                      <>
                        {" "}
                        · <em className={v.tono}>{v.texto}</em>
                      </>
                    ) : null;
                  })()}
                  {g.recargo ? ` · recargo ${pesos(g.recargo.monto)} → ${g.recargo.loAsume === "todos" ? "todos" : nombre(g.recargo.loAsume)}` : ""}
                </span>
              </div>
              <b className="num">{pesos(g.monto)}</b>
            </div>
          );
        })}
        {h.pagos.map((p) => (
          <div key={p.id} className="linea pago">
            <span className="ico">
              <ArrowLeftRight size={18} />
            </span>
            <div className="txt">
              {nombre(p.de)} → {nombre(p.a)}
              <span>
                {p.fecha} · {p.aTiempo ? "a tiempo" : "con atraso"}
              </span>
            </div>
            <b className="num">{pesos(p.monto)}</b>
          </div>
        ))}
      </section>
      <p className="fine">Roomies no mueve tu plata: lleva las cuentas claras. Cada quien paga desde su banco.</p>
    </div>
  );
}
