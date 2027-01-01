"use client";
// Plan Familia para el admin: cuántas familias lo usaron este mes frente al
// umbral para empezar a cobrarlo (docs/negocio-precios.md del backend). Solo
// informa; cobrar o no lo decide el equipo.
import { useEffect, useState } from "react";
import { Alerta, Spinner } from "@/components/comun/ui";
import { Dato, Tarjeta } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import { estadoPlanFamilia, type PlanFamiliaAdmin } from "@/lib/panel/equipo";
import { mesDe } from "@/lib/pagos/movimientos-vista";

export default function PlanFamilia() {
  const t = useT();
  const [d, setD] = useState<PlanFamiliaAdmin | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<PlanFamiliaAdmin>(`/api/admin/plan-familia?mes=${mesDe(new Date())}`).then(setD, (e: Error) => setError(e.message));
  }, []);

  const estado = d ? estadoPlanFamilia(d) : null;

  return (
    <Tarjeta titulo={t("Plan Familia")}>
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      {!d && !error && <Spinner className="h-6 w-6 text-ink/40" />}
      {d && estado && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Dato label={t("Familias")} valor={d.familias.toLocaleString("es-BO")} />
            <Dato label={t("Lo usaron este mes")} valor={d.activas.toLocaleString("es-BO")} sub={t("con un envío o un pedido entre sus miembros")} />
            <Dato label={t("Uso")} valor={`${d.uso}%`} sub={t("se cobra desde el {0}%", { 0: d.umbral })} destacado />
          </div>
          <div
            className="relative h-2.5 w-full rounded-full bg-ink/5"
            role="meter"
            aria-label={t("Uso del plan Familia")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={d.uso}
          >
            <div className={`h-full rounded-full ${d.listo ? "bg-lime" : "bg-brand"}`} style={{ width: `${Math.min(100, d.uso)}%` }} />
            {/* La marca del umbral: desde ahí se cobra. */}
            <div aria-hidden="true" className="absolute -top-1 h-4.5 w-0.5 bg-ink/60" style={{ left: `${d.umbral}%` }} />
          </div>
          <p className={`text-sm font-semibold ${estado.tono === "lime" ? "text-lime" : "text-ink/70"}`}>{t(estado.texto)}</p>
        </div>
      )}
    </Tarjeta>
  );
}
