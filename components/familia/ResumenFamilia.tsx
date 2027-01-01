"use client";
// "Este mes en tu familia": cuánto se enviaron entre ustedes y cómo van los
// pedidos. Cuenta solo lo que pasó entre miembros; nadie ve el saldo ni los
// movimientos de otro. Si falla, no se muestra (no es lo principal de la página).
import { useEffect, useState } from "react";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useIdioma, useT } from "@/lib/idioma/idioma";
import { mesDe, nombreDelMes } from "@/lib/pagos/movimientos-vista";
import { cifrasDelResumen, type ResumenFamilia as TResumen } from "@/lib/familia/familia";

/** `version` cambia cuando algo pasó en la familia, para volver a pedir el resumen. */
export default function ResumenFamilia({ version }: { version: unknown }) {
  const t = useT();
  const idioma = useIdioma();
  const url = `/api/familia/resumen?mes=${mesDe(new Date())}`;
  const [resumen, setResumen] = useState<TResumen | null>(() => enCache<{ resumen: TResumen }>(url)?.resumen ?? null);

  useEffect(() => {
    let vivo = true;
    consultar<{ resumen: TResumen }>(url).then(
      (r) => vivo && setResumen(r.resumen),
      () => undefined,
    );
    return () => {
      vivo = false;
    };
  }, [url, version]);

  if (!resumen) return null;
  const cifras = cifrasDelResumen(resumen);

  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="resumen-familia">
      <h2 id="resumen-familia" className="font-display text-lg font-bold text-ink">
        {t("{0} en tu familia", { 0: nombreDelMes(resumen.mes, idioma) })}
      </h2>
      {cifras.length === 0 ? (
        <p className="mt-3 text-ink/60">{t("Todavía no se enviaron ni pidieron dinero este mes.")}</p>
      ) : (
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {cifras.map((c) => (
            <div key={c.etiqueta} className="flex flex-col-reverse justify-end">
              <dt className="text-sm text-ink/60">{t(c.etiqueta)}</dt>
              <dd className="font-display text-2xl font-bold tabular-nums text-ink">{t(c.valor)}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
