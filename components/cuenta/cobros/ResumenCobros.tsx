"use client";
// Resumen del mes en Cobrar: cuánto le pagaron a la persona por sus cobros y
// qué sigue abierto. Se renueva junto con la lista (cuando llega un pago).
import { Spinner } from "@/components/comun/ui";
import { useIdioma, useT } from "@/lib/idioma/idioma";
import { resumenParaVer, type ResumenCobros as Resumen } from "@/lib/cobros/cobro";
import { nombreDelMes } from "@/lib/pagos/movimientos-vista";

export default function ResumenCobros({ resumen }: { resumen: Resumen | null }) {
  const t = useT();
  const idioma = useIdioma();
  if (!resumen) {
    return (
      <section className="nb-card grid min-h-28 place-items-center p-6" aria-busy="true">
        <Spinner className="h-6 w-6 text-ink/40" />
        <span className="sr-only">{t("Cargando lo cobrado del mes")}</span>
      </section>
    );
  }
  const v = resumenParaVer(resumen);
  return (
    <section className="nb-card grid gap-4 p-6 sm:grid-cols-2 sm:p-8" aria-labelledby="resumen-cobros">
      <div>
        <h2 id="resumen-cobros" className="text-sm font-semibold text-ink/70">
          {t("Cobrado en {0}", { 0: nombreDelMes(resumen.mes, idioma) })}
        </h2>
        <p className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">{v.cobrado}</p>
        <p className="mt-1 text-sm text-ink/60">{t(v.pagos)}</p>
      </div>
      <div className="sm:border-l sm:border-line sm:pl-6">
        <p className="text-sm font-semibold text-ink/70">{t("Abiertos ahora")}</p>
        <p className="mt-1 text-lg font-bold text-ink">{t(v.abiertos)}</p>
        {v.porCobrar && <p className="mt-1 text-sm tabular-nums text-ink/60">{t(v.porCobrar)}</p>}
      </div>
    </section>
  );
}
