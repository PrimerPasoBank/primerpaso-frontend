"use client";
// Detalle de un movimiento en un panel lateral. Es un <dialog> nativo con
// showModal(): atrapa el foco, se cierra con Escape y devuelve el foco a la
// fila que lo abrió. Muestra al instante lo que ya trae la lista y completa
// con GET /api/movimientos/{id} (código, otra parte y comprobante).
import { useEffect, useRef, useState } from "react";
import { useT } from "@/lib/idioma/idioma";
import { Alerta, Spinner } from "@/components/comun/ui";
import { BotonCopiar, MontoMovimiento } from "@/components/cuenta/piezas";
import IconoMovimiento from "@/components/cuenta/movimientos/IconoMovimiento";
import { api } from "@/lib/comun/cliente";
import { fechaCompleta } from "@/lib/comun/tiempo";
import { iconoDe } from "@/lib/pagos/movimientos-vista";
import type { DetalleMovimiento as Detalle, Movimiento } from "@/lib/pagos/describir";

type Props = { id: string; base?: Movimiento; onCerrar: () => void };

function Fila({ nombre, children }: { nombre: string; children: React.ReactNode }) {
  const t = useT();
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-ink/60">{t(nombre)}</dt>
      <dd className="min-w-0 break-words text-right font-semibold text-ink">{children}</dd>
    </div>
  );
}

export default function DetalleMovimiento({ id, base, onCerrar }: Props) {
  const t = useT();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [cargado, setCargado] = useState<{ id: string; detalle?: Detalle; error?: string } | null>(null);
  const detalle = cargado?.id === id ? cargado.detalle : undefined;
  const error = cargado?.id === id ? cargado.error : undefined;
  const m: Movimiento | undefined = detalle ?? base;

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  useEffect(() => {
    let vigente = true;
    api<{ movimiento: Detalle }>(`/api/movimientos/${encodeURIComponent(id)}`).then(
      (r) => vigente && setCargado({ id, detalle: r.movimiento }),
      (e) => vigente && setCargado({ id, error: (e as Error).message }),
    );
    return () => {
      vigente = false;
    };
  }, [id]);

  const entra = m ? BigInt(m.stroops) > 0n : false;
  const otra = detalle?.contraparte;
  return (
    <dialog
      ref={dialogo}
      onClose={onCerrar}
      onClick={(e) => e.target === dialogo.current && dialogo.current?.close()}
      aria-labelledby="detalle-titulo"
      className="nb-panel m-0 ml-auto h-dvh max-h-none w-full max-w-md overflow-y-auto bg-white p-0 text-ink backdrop:bg-ink/40"
    >
      <div className="flex min-h-full flex-col p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-ink/60">{t("Detalle del movimiento")}</p>
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand"
            aria-label={t("Cerrar")}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {!m && !error && (
          <div className="grid flex-1 place-items-center" role="status" aria-label={t("Cargando")}>
            <Spinner className="h-8 w-8 text-brandink" />
          </div>
        )}
        {error && !m && <Alerta tipo="error">{t(error)}</Alerta>}

        {m && (
          <>
            <div className="mt-4 flex flex-col items-center text-center">
              <IconoMovimiento m={m} />
              <h2 id="detalle-titulo" className="mt-3 text-lg font-semibold text-ink">
                {t(m.titulo)}
              </h2>
              <MontoMovimiento stroops={BigInt(m.stroops)} className="mt-1 font-display text-4xl" />
              <p className="mt-1 text-sm text-ink/60">{fechaCompleta(m.fecha)}</p>
            </div>

            <dl className="mt-6 divide-y divide-line border-y border-line">
              <Fila nombre="Tipo">{t(iconoDe(m).alt)}</Fila>
              {m.nota && <Fila nombre="Nota">{t(m.nota)}</Fila>}
              {otra && (
                <Fila nombre={entra ? "De" : "Para"}>
                  {"cuenta" in otra ? (
                    otra.cuenta
                  ) : (
                    <>
                      {otra.nombre}
                      {otra.handle && <span className="block text-sm font-normal text-ink/60">@{otra.handle}</span>}
                    </>
                  )}
                </Fila>
              )}
              {detalle && (
                <Fila nombre="Código">
                  <span className="flex items-center justify-end gap-2">
                    <span className="whitespace-nowrap tabular-nums">{detalle.codigo}</span>
                    <BotonCopiar texto={detalle.codigo}>{t("Copiar")}</BotonCopiar>
                  </span>
                </Fila>
              )}
            </dl>
            {detalle && <p className="mt-2 text-sm text-ink/60">{t("Si necesitas ayuda con este movimiento, comparte este código con soporte.")}</p>}

            {m.link && (
              <section className="mt-6 rounded-2xl bg-cream p-4" aria-labelledby="detalle-red">
                <h3 id="detalle-red" className="font-semibold text-ink">
                  {t("Comprobante en la red")}
                </h3>
                <p className="mt-1 text-sm text-ink/70">
                  {t("Cada movimiento queda en el registro público de Stellar. Ahí cualquiera puede confirmar que ocurrió, sin ver tu nombre.")}
                </p>
                <a
                  href={m.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2"
                >
                  {t("Ver en la red")}
                  <span className="sr-only"> ({t("se abre en otra pestaña")})</span>
                </a>
              </section>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
