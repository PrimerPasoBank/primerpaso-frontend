"use client";
// Métricas del neobanco: indicadores del período elegido frente al anterior,
// envíos por día y en qué punto del alta están los clientes.
import { useEffect, useState } from "react";
import { Alerta, Spinner } from "@/components/comun/ui";
import { Barra, Tarjeta } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { dinero, porcentaje, textoVariacion, type DiaMetricas, type Metricas as Datos } from "@/lib/panel/equipo";

const PERIODOS = [7, 30, 90] as const;

const diaCorto = (dia: string) =>
  new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${dia}T00:00:00Z`));

export default function Metricas() {
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(30);
  const [d, setD] = useState<Datos | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let vigente = true;
    api<Datos>(`/api/admin/metricas?dias=${dias}`).then(
      (r) => vigente && (setD(r), setError("")),
      (e: Error) => vigente && setError(e.message),
    );
    return () => {
      vigente = false;
    };
  }, [dias]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">{d ? `Hasta el ${diaCorto(d.hasta)}, en hora de Bolivia.` : " "}</p>
        <div role="radiogroup" aria-label="Período" className="inline-flex rounded-full bg-cream p-1 text-sm font-semibold">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={dias === p}
              onClick={() => setDias(p)}
              className={`min-h-9 rounded-full px-4 ${dias === p ? "bg-white text-brandink nb-shadow-sm" : "text-ink/60 hover:text-ink"}`}
            >
              {p} días
            </button>
          ))}
        </div>
      </div>

      {error && <Alerta tipo="error">{error}</Alerta>}
      {!d && !error && <Spinner className="h-6 w-6 text-ink/40" />}
      {d && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Indicador titulo="Envíos" valor={d.periodo.envios.toLocaleString("es-BO")} cambio={d.periodo.variacion.envios} />
            <Indicador titulo="Volumen enviado" valor={dinero(d.periodo.volumen)} cambio={d.periodo.variacion.volumen} />
            <Indicador titulo="Altas" valor={d.periodo.altas.toLocaleString("es-BO")} cambio={d.periodo.variacion.altas} />
            <Indicador
              titulo="Cobros pagados"
              valor={d.periodo.tasaDeCobro === null ? "Sin cobros" : `${d.periodo.tasaDeCobro} %`}
              detalle={`${d.periodo.cobrosPagados} de ${d.periodo.cobrosCreados} creados`}
            />
          </div>

          <Tarjeta titulo="Envíos por día">
            <Grafico serie={d.serie} />
          </Tarjeta>

          <Tarjeta titulo="Clientes">
            <Embudo c={d.clientes} />
          </Tarjeta>
        </>
      )}
    </div>
  );
}

function Indicador({ titulo, valor, cambio, detalle }: { titulo: string; valor: string; cambio?: number | null; detalle?: string }) {
  const v = cambio === undefined ? null : textoVariacion(cambio);
  return (
    <section className="nb-card p-5">
      <h3 className="text-sm text-ink/60">{titulo}</h3>
      <p className="mt-1 font-display text-3xl font-bold tabular-nums text-ink">{valor}</p>
      <p className="mt-1 text-sm text-ink/60">
        {detalle ?? (v ? <>{v} frente al período anterior</> : "Sin período anterior para comparar")}
      </p>
    </section>
  );
}

/** Barras de una sola serie: sin leyenda, con tooltip por barra y la tabla para leerla sin el gráfico. */
function Grafico({ serie }: { serie: DiaMetricas[] }) {
  const [foco, setFoco] = useState<number | null>(null);
  const max = Math.max(1, ...serie.map((s) => s.envios));
  const total = serie.reduce((t, s) => t + s.envios, 0);
  if (total === 0) return <p className="py-8 text-center text-sm text-ink/60">No hubo envíos confirmados en este período.</p>;
  const sel = foco === null ? null : serie[foco];

  return (
    <div>
      <div className="relative">
        <p className="absolute right-0 top-0 text-xs tabular-nums text-ink/50">máx. {max}</p>
        <div className="flex h-48 items-end gap-[2px] border-b border-line pt-5" onMouseLeave={() => setFoco(null)}>
          {serie.map((s, i) => (
            <button
              key={s.dia}
              type="button"
              aria-label={`${diaCorto(s.dia)}: ${s.envios} envíos`}
              onMouseEnter={() => setFoco(i)}
              onFocus={() => setFoco(i)}
              onBlur={() => setFoco(null)}
              className="group flex h-full min-w-0 flex-1 items-end focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span
                className={`block w-full rounded-t-[4px] ${foco === i ? "bg-brandink" : "bg-brand"}`}
                style={{ height: s.envios === 0 ? 0 : `${Math.max(2, (s.envios / max) * 100)}%` }}
              />
            </button>
          ))}
        </div>
        {sel && (
          <div role="status" className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 rounded-xl bg-ink px-3 py-2 text-xs text-white shadow">
            <strong>{diaCorto(sel.dia)}</strong> · {sel.envios} envíos · {dinero(sel.volumen)} · {sel.altas} altas
          </div>
        )}
        <div className="mt-2 flex justify-between text-xs text-ink/50">
          <span>{diaCorto(serie[0].dia)}</span>
          <span>{diaCorto(serie[serie.length - 1].dia)}</span>
        </div>
      </div>
      <details className="mt-4 text-sm">
        <summary className="cursor-pointer font-semibold text-brandink">Ver como tabla</summary>
        <div className="mt-3 max-h-72 overflow-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-ink/60">
              <tr>
                <th className="py-1 font-semibold">Día</th>
                <th className="py-1 text-right font-semibold">Envíos</th>
                <th className="py-1 text-right font-semibold">Volumen</th>
                <th className="py-1 text-right font-semibold">Altas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {serie.map((s) => (
                <tr key={s.dia}>
                  <td className="py-1">{diaCorto(s.dia)}</td>
                  <td className="py-1 text-right">{s.envios}</td>
                  <td className="py-1 text-right">{dinero(s.volumen)}</td>
                  <td className="py-1 text-right">{s.altas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/** Cuántos clientes llegaron a cada paso del alta. */
function Embudo({ c }: { c: Datos["clientes"] }) {
  const pasos = [
    { txt: "Abrieron su cuenta", n: c.total },
    { txt: "Eligieron su @usuario", n: c.conUsuario },
    { txt: "Crearon su passkey", n: c.conPasskey },
  ];
  return (
    <div className="space-y-4">
      {pasos.map((p) => (
        <div key={p.txt}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-ink">{p.txt}</span>
            <span className="tabular-nums text-ink/70">
              {p.n.toLocaleString("es-BO")} · {porcentaje(p.n, c.total)} %
            </span>
          </div>
          <Barra pct={porcentaje(p.n, c.total)} />
        </div>
      ))}
      {c.congeladas > 0 && <p className="text-sm text-coral">{c.congeladas} cuentas congeladas.</p>}
    </div>
  );
}
