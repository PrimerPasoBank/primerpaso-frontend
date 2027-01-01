"use client";
import { useT } from "@/lib/idioma/idioma";

import Link from "next/link";
import { useState } from "react";
import { useParametros } from "@/components/comun/SimuladorPrestamo";
import { fmt, simular } from "@/lib/creditos/calculos";
import { usdABs } from "@/lib/negocio/cotizacion";
import { useCotizacion } from "@/lib/negocio/useCotizacion";

const CUOTAS = 10;

/** El simulador de la portada: mueve el monto y muestra los números del contrato. */
export default function Simulador() {
  const t = useT();
  const p = useParametros();
  const cotizacion = useCotizacion();
  const [elegido, setElegido] = useState(1000);
  const monto = Math.min(Math.max(elegido, p.min_amount_usd), p.max_amount_usd);
  const s = simular(monto, Math.min(CUOTAS, p.max_installments), p);
  const datos = [
    ["Garantía que apartas", s.garantia],
    ["Recibes (menos comisión)", s.recibes],
    [t("1ª de {n} cuotas", { n: s.cuotas }), s.calendario[0].total],
    ["Costo total", s.costoNeto],
  ] as const;

  return (
    <section id="simulador" className="scroll-mt-10 bg-brand px-4 py-14 text-white sm:px-6 sm:py-24 lg:py-32">
      <div className="mx-auto grid max-w-[1240px] items-center gap-14 lg:grid-cols-2">
        <div>
          <h2 className="text-[clamp(2.75rem,6vw,5.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.04em]">
            {t("Mueve.")}
            <br />
            <span className="text-[#ffc2bd]">{t("Calcula.")}</span>
          </h2>
          <p className="mt-7 max-w-md text-lg leading-relaxed">
            {t("Ves la garantía, la cuota y el costo antes de confirmar. {tasa}% anual sobre saldo y {comision}% de comisión.", { tasa: p.rate_bps / 100, comision: p.origination_fee_bps / 100 })}
          </p>
        </div>
        <div className="min-w-0 rounded-[2.25rem] bg-white p-6 text-ink sm:p-10">
          <label htmlFor="sim-monto" className="text-[15px] font-semibold text-[#565d7a]">
            {t("Quiero un préstamo de")}
          </label>
          <p className="font-display text-[clamp(3rem,6vw,4.75rem)] font-bold leading-tight tracking-tight">$ {fmt(monto)}</p>
          <input
            id="sim-monto"
            type="range"
            min={p.min_amount_usd}
            max={p.max_amount_usd}
            step={50}
            value={monto}
            onChange={(e) => setElegido(Number(e.target.value))}
            className="h-11 w-full accent-brand"
          />
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {datos.map(([titulo, valor], i) => (
              <div key={titulo} className="rounded-[1.25rem] bg-[#f4f6fe] p-5" data-testid={i === 2 ? "primera-cuota" : undefined}>
                <dt className="text-[13px] font-semibold text-[#565d7a]">{t(titulo)}</dt>
                <dd className="mt-1.5 font-display text-[28px] font-bold tabular-nums">$ {fmt(valor)}</dd>
                {i === 2 && cotizacion && <dd className="text-sm font-semibold tabular-nums text-[#565d7a]">{usdABs(valor, cotizacion)}</dd>}
              </div>
            ))}
          </dl>
          <Link href="/registro" className="mt-6 block rounded-full bg-brand p-5 text-center font-bold text-white">
            {t("Quiero este préstamo")}
          </Link>
        </div>
      </div>
    </section>
  );
}
