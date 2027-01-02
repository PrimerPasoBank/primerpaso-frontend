"use client";

import { useT } from "@/lib/idioma/idioma";
// Próxima cuota del crédito en el Inicio. Sin crédito activo se invita a
// conocer Crédito; con una cuota cerca o atrasada, se avisa con color.
import Link from "next/link";
import { textoProximaCuota, type ProximaCuota as TProximaCuota } from "@/lib/creditos/cuota";
import { usdABs } from "@/lib/negocio/cotizacion";
import { useCotizacion } from "@/lib/negocio/useCotizacion";

const TONOS = {
  neutro: "nb-card",
  pronto: "rounded-3xl border border-sun/50 bg-sun/10",
  atrasada: "rounded-3xl border border-coral/40 bg-coral/10",
} as const;

export default function ProximaCuota({ cuota }: { cuota: TProximaCuota | null }) {
  const t = useT();
  const cotizacion = useCotizacion();
  if (!cuota) {
    return (
      <section className="nb-card p-6">
        <h2 className="font-display text-lg font-bold text-ink">{t("Tu crédito")}</h2>
        <p className="mt-2 text-sm text-ink/70">{t("Pide un préstamo para tus estudios con tu saldo como garantía y sigue tus pagos.")}</p>
        <Link href="/app/credito" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brandink">{t("Ir a Crédito")}</Link>
      </section>
    );
  }
  const aviso = textoProximaCuota(cuota);
  return (
    <section aria-labelledby="proxima-cuota" className={`${TONOS[aviso.tono]} p-6`}>
      <h2 id="proxima-cuota" className="text-sm font-semibold text-ink/70">
        {cuota.atrasada ? t("Cuota atrasada") : t("Próxima cuota")}
      </h2>
      <p className={`mt-1 font-display text-3xl font-bold tabular-nums ${cuota.atrasada ? "text-coral" : "text-ink"}`}>{t(aviso.titulo)}</p>
      {cotizacion && <p className="text-sm font-semibold tabular-nums text-ink/60">{usdABs(cuota.monto, cotizacion)}</p>}
      <p className="mt-2 text-sm text-ink/70">{t(aviso.detalle)}</p>
      <Link
        href="/app/credito"
        className="mt-4 inline-flex min-h-11 items-center rounded-2xl bg-brandink px-5 text-sm font-semibold text-white hover:opacity-90"
      >{t("Pagar cuota")}</Link>
    </section>
  );
}
