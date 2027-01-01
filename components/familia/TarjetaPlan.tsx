"use client";
// El plan Familia: qué cuesta (gratis en el piloto) y qué trae. Lo ve toda la
// familia; el precio es por familia, no por persona.
import { useT } from "@/lib/idioma/idioma";
import { BENEFICIOS_FAMILIA, textoDelPlan, type PlanFamilia } from "@/lib/familia/familia";

export default function TarjetaPlan({ plan, personas }: { plan: PlanFamilia; personas: number }) {
  const t = useT();
  const texto = textoDelPlan(plan, personas);
  return (
    <section className="nb-card p-6 sm:p-8" aria-labelledby="plan-familia">
      <h2 id="plan-familia" className="font-display text-lg font-bold text-ink">{t("Plan Familia")}</h2>
      <p className="mt-2 font-display text-2xl font-bold text-brandink">{t(texto.precio)}</p>
      <p className="mt-1 text-sm text-ink/60">{t(texto.detalle)}</p>
      <ul className="mt-4 space-y-2">
        {BENEFICIOS_FAMILIA.map((b) => (
          <li key={b} className="flex gap-2 text-sm text-ink/80">
            <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-brand" fill="currentColor">
              <path d="M8 13.6 4.4 10l-1.4 1.4L8 16.4l9-9-1.4-1.4z" />
            </svg>
            {t(b)}
          </li>
        ))}
      </ul>
    </section>
  );
}
