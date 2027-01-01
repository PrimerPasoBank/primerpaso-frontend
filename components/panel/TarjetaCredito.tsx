"use client";

import { useT } from "@/lib/idioma/idioma";
// Puntaje, historial y credencial on-chain del usuario.
import Link from "next/link";
import { Tarjeta, fecha } from "@/components/panel/comunes";

export type Credito = {
  saldoUsdc: number;
  perfil: {
    address: string;
    puntaje: number;
    aTiempo: number;
    atrasadas: number;
    defaults: number;
    prestamosPagados: number;
    credencial: null | { emitida: string; prestamosPagados: number };
  };
  /** De dónde sale el puntaje, en palabras (docs/api-credito.md del backend). */
  explicacion?: ExplicacionPuntaje;
};

export type ExplicacionPuntaje = {
  puntaje: number;
  nivel: string;
  partes: { texto: string; puntos: number }[];
  consejo: string;
};

export function Puntaje({ valor }: { valor: number }) {
  const t = useT();
  const pct = ((valor - 300) / (850 - 300)) * 100;
  const color = valor >= 650 ? "text-brandink" : valor >= 500 ? "text-brandink" : "text-ink";
  return (
    <div>
      <p className={`text-4xl font-bold ${color}`}>{t(valor)}</p>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gradient-to-r from-amber-200 via-teal-200 to-emerald-300">
        <div className="relative h-full" style={{ width: `${pct}%` }}>
          <span className="absolute -right-1 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-slate-800" />
        </div>
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-ink/50">
        <span>300</span>
        <span>850</span>
      </div>
    </div>
  );
}

export default function TarjetaCredito({ credito, wallet }: { credito: Credito | null; wallet: string }) {
  const t = useT();
  const p = credito?.perfil;
  return (
    <Tarjeta
      titulo={t("Tu historial crediticio")}
      accion={
        <Link href={`/verificar/${wallet}`} className="text-xs font-semibold text-brandink hover:underline">{t("Ver verificador público ↗")}</Link>
      }
    >
      {!p ? (
        <p className="text-sm text-ink/60">{t("Cargando tu historial…")}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-ink/50">{t("Puntaje")}</p>
            <div className="mt-1">
              <Puntaje valor={p.puntaje} />
            </div>
          </div>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink/60">{t("Cuotas a tiempo")}</dt>
              <dd className="font-semibold text-brandink">{t(p.aTiempo)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink/60">{t("Con atraso")}</dt>
              <dd className="font-semibold text-ink/80">{t(p.atrasadas)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink/60">{t("Préstamos pagados")}</dt>
              <dd className="font-semibold text-ink/80">{t(p.prestamosPagados)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink/60">{t("Liquidaciones")}</dt>
              <dd className={`font-semibold ${p.defaults ? "text-coral" : "text-ink/80"}`}>{t(p.defaults)}</dd>
            </div>
          </dl>
          <div>
            {p.credencial ? (
              <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-brandink">{t("Credencial pública")}</p>
                <p className="mt-1 font-semibold text-ink">{t("Buen pagador ✓")}</p>
                <p className="mt-1 text-xs text-ink/60">{t("{0} préstamo(s) pagado(s) · emitida {1}", { 0: p.credencial.prestamosPagados, 1: fecha(p.credencial.emitida) })}</p>
                <p className="mt-1 text-[11px] text-ink/50">{t("No se puede transferir: queda ligada a tu cuenta.")}</p>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-line p-4 text-xs text-ink/60">{t("Al terminar de pagar tu primer préstamo recibes una")}{" "}<strong>{t("credencial de buen pagador")}</strong>{" "}{t("que cualquiera puede verificar.")}</div>
            )}
          </div>
        </div>
      )}
      {credito?.explicacion && <Explicacion e={credito.explicacion} />}
    </Tarjeta>
  );
}

/** Cada parte del puntaje con sus puntos, el nivel y un consejo para subirlo. */
function Explicacion({ e }: { e: ExplicacionPuntaje }) {
  const t = useT();
  return (
    <div className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
      <div>
        <p id="partes-puntaje" className="text-sm font-bold text-ink">{t("De dónde sale tu puntaje")}</p>
        <ul aria-labelledby="partes-puntaje" className="mt-2 space-y-1 text-sm">
          {e.partes.map((p) => (
            <li key={p.texto} className="flex justify-between gap-3">
              <span className="text-ink/70">{t(p.texto)}</span>
              <span className={`font-semibold tabular-nums ${p.puntos < 0 ? "text-coral" : "text-brandink"}`}>
                {p.puntos < 0 ? `−${-p.puntos}` : `+${p.puntos}`}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-brand/10 p-4">
        <p className="text-sm font-bold text-brandink">{t("Nivel: {0}", { 0: t(e.nivel) })}</p>
        <p className="mt-1 text-sm text-ink/80">{t(e.consejo)}</p>
      </div>
    </div>
  );
}
