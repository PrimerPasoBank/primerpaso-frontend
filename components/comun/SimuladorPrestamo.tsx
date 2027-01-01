"use client";
import { useT } from "@/lib/idioma/idioma";
// Simulador del préstamo con la misma matemática del contrato.
// Arranca en el ejemplo de referencia: 1.000 USDC en 10 cuotas.

import { useEffect, useMemo, useState } from "react";
import { PARAMETROS_BASE, fmt, simular, type Parametros } from "@/lib/creditos/calculos";
import { usdABs } from "@/lib/negocio/cotizacion";
import { pasosDeLaGarantia } from "@/lib/creditos/garantia";
import { useCotizacion } from "@/lib/negocio/useCotizacion";

/** Monto en dólares como lo ve el cliente: "$ 1.250". */
const usd = (n: number) => `$ ${fmt(n)}`;
import { pedirApi } from "@/lib/comun/url-api";

/** Lee los parámetros vigentes (públicos) una sola vez. */
export function useParametros(): Parametros {
  const [p, setP] = useState<Parametros>(PARAMETROS_BASE);
  useEffect(() => {
    pedirApi("/api/settings")
      .then((r) => r.json())
      .then(({ settings: s }) => {
        if (!s) return;
        setP({
          max_ltv_bps: s.max_ltv_bps,
          rate_bps: s.rate_bps,
          origination_fee_bps: s.origination_fee_bps,
          late_fee_bps: s.late_fee_bps,
          min_amount_usd: Number(s.min_amount_usd),
          max_amount_usd: Number(s.max_amount_usd),
          max_installments: s.max_installments,
        });
      })
      .catch(() => {});
  }, []);
  return p;
}

export default function SimuladorPrestamo({
  montoInicial = 1000,
  cuotasIniciales = 10,
  onUsar,
  textoUsar = "Solicitar este préstamo",
}: {
  montoInicial?: number;
  cuotasIniciales?: number;
  onUsar?: (monto: number, cuotas: number) => void;
  textoUsar?: string;
}) {
  const t = useT();
  const p = useParametros();
  const cotizacion = useCotizacion();
  const [monto, setMonto] = useState(montoInicial);
  const [cuotas, setCuotas] = useState(cuotasIniciales);
  const montoValido = Math.min(Math.max(monto || 0, p.min_amount_usd), p.max_amount_usd);
  const s = useMemo(() => simular(montoValido, Math.min(cuotas, p.max_installments), p), [montoValido, cuotas, p]);
  const fueraDeRango = monto < p.min_amount_usd || monto > p.max_amount_usd;

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-5">
      {/* Controles y resumen */}
      <div className="min-w-0 lg:col-span-2">
        <div className="nb-card p-6">
          <label htmlFor="sim-monto" className="block text-sm font-bold text-ink">{t("¿Cuánto necesitas? (en dólares)")}</label>
          <input
            id="sim-monto"
            type="number"
            min={p.min_amount_usd}
            max={p.max_amount_usd}
            step={50}
            value={monto}
            onChange={(e) => setMonto(Number(e.target.value))}
            className="mt-2 w-full rounded-xl border border-line px-3 py-2 text-lg font-bold text-ink outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
          <input
            type="range"
            aria-label={t("Monto del crédito, en dólares")}
            min={p.min_amount_usd}
            max={p.max_amount_usd}
            step={50}
            value={montoValido}
            onChange={(e) => setMonto(Number(e.target.value))}
            className="mt-4 w-full accent-brand"
          />
          <div className="mt-1 flex justify-between text-xs text-ink/50">
            <span>{usd(p.min_amount_usd)}</span>
            <span>{usd(p.max_amount_usd)}</span>
          </div>
          {fueraDeRango && (
            <p className="mt-1 text-xs text-ink">{t("Puedes pedir desde {0} hasta {1}.", { 0: usd(p.min_amount_usd), 1: usd(p.max_amount_usd) })}</p>
          )}

          <label htmlFor="sim-cuotas" className="mt-5 block text-sm font-bold text-ink">{t("Cuotas mensuales:")}{" "}<span className="font-bold text-brandink">{t(s.cuotas)}</span>
          </label>
          <input
            id="sim-cuotas"
            type="range"
            min={1}
            max={p.max_installments}
            value={s.cuotas}
            onChange={(e) => setCuotas(Number(e.target.value))}
            className="mt-2 w-full accent-brand"
          />

          <div className="mt-6 rounded-xl bg-brand/10 p-4" data-testid="primera-cuota">
            <p className="text-xs font-semibold text-brandink">{t("Tu cuota del primer mes")}</p>
            <p className="text-2xl font-bold tabular-nums text-ink">{usd(s.calendario[0].total)}</p>
            {cotizacion && <p className="text-sm font-semibold tabular-nums text-ink/60">{t(usdABs(s.calendario[0].total, cotizacion))}</p>}
            <p className="mt-1 text-[11px] text-ink/50">{t("Las siguientes bajan un poco: el interés se calcula sobre lo que todavía debes.")}</p>
          </div>

          <dl className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
            <Fila titulo={t("Garantía que apartas")} v={usd(s.garantia)} />
            <Fila titulo={t("Comisión de apertura ({0}%)", { 0: p.origination_fee_bps / 100 })} v={`− ${usd(s.comision)}`} />
            <Fila titulo={t("Recibes en tu cuenta")} v={usd(s.recibes)} fuerte />
            <Fila titulo={t("Interés total ({0}% al año sobre lo que debes)", { 0: p.rate_bps / 100 })} v={usd(s.interesTotal)} />
          </dl>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-cream p-3">
              <p className="text-xs font-semibold text-ink/60">{t("Pagas en total")}</p>
              <p className="text-lg font-bold text-ink">{usd(s.totalPagado)}</p>
              <p className="text-[11px] text-ink/50">{t("lo que pediste más el interés")}</p>
            </div>
            <div className="rounded-xl bg-brand/15 p-3">
              <p className="text-xs font-semibold text-brandink">{t("Lo que te cuesta")}</p>
              <p className="text-lg font-bold text-brandink">{usd(s.costoNeto)}</p>
              <p className="text-[11px] text-brandink/70">{t("interés y comisión: {0}% de lo que pides", { 0: fmt(s.costoNetoPct) })}</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-ink/50">{t("Al terminar recuperas toda tu garantía ({0}). Son los montos exactos si pagas a tiempo.", { 0: usd(s.garantia) })}</p>

          {onUsar && (
            <button
              type="button"
              disabled={fueraDeRango}
              onClick={() => onUsar(s.monto, s.cuotas)}
              className="mt-5 w-full rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white nb-shadow nb-press disabled:opacity-50"
            >
              {t(textoUsar)}
            </button>
          )}
        </div>
      </div>

      {/* Calendario */}
      <div className="min-w-0 lg:col-span-3">
        <div className="h-full rounded-3xl bg-white p-6 nb-shadow">
          <h3 className="text-lg font-bold text-ink">{t("Tus cuotas y tu garantía")}</h3>
          <p className="mt-1 text-sm font-medium text-ink/60">{t("Cada cuota paga capital e interés, y te devuelve parte de tu garantía.")}</p>
          <ol aria-label={t("Cómo funciona tu garantía")} className="mt-4 grid gap-2 sm:grid-cols-3">
            {pasosDeLaGarantia(s).map((paso, i) => (
              <li key={paso} className="flex gap-2 rounded-xl bg-cream p-3 text-xs text-ink/80">
                <span aria-hidden className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">{i + 1}</span>
                <span>{t(paso)}</span>
              </li>
            ))}
          </ol>
          <div className="mt-5 max-h-[420px] overflow-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead className="sticky top-0">
                <tr className="bg-cream text-left text-xs font-bold uppercase tracking-wide text-ink/60">
                  <th className="px-3 py-2.5 font-medium">#</th>
                  <th className="px-3 py-2.5 font-medium">{t("Cuota")}</th>
                  <th className="px-3 py-2.5 font-medium">{t("Interés")}</th>
                  <th className="px-3 py-2.5 font-medium">{t("Te devuelve")}</th>
                  <th className="px-3 py-2.5 font-medium">{t("Saldo")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {s.calendario.map((c) => (
                  <tr key={c.numero} className="text-ink/80">
                    <td className="px-3 py-2.5 font-medium">{c.numero}</td>
                    <td className="px-3 py-2.5 font-semibold">{fmt(c.total)}</td>
                    <td className="px-3 py-2.5 text-ink/60">{fmt(c.interes)}</td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold text-brandink">+{fmt(c.garantiaLiberada)}</span>
                      <span className="ml-1.5 text-xs text-ink/50">({fmt(c.garantiaLiberadaAcumulada)})</span>
                    </td>
                    <td className="px-3 py-2.5 text-ink/60">{fmt(c.saldoDespues)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function Fila({ titulo, v, fuerte }: { titulo: string; v: string; fuerte?: boolean }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink/60">{t(titulo)}</dt>
      <dd className={fuerte ? "text-lg font-bold text-brandink" : "font-semibold text-ink"}>{t(v)}</dd>
    </div>
  );
}
