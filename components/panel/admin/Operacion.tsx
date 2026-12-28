"use client";
import { useT } from "@/lib/idioma/idioma";
// Estado de la operación: si el lector de la red está al día y si quedan
// envíos sin resolver. Se actualiza solo cada 30 segundos.
import { useCallback, useEffect, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Dato, Tarjeta, fecha } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { LECTOR, segundosATexto, type EstadoOperacion } from "@/lib/panel/equipo";

const TONO = { ok: "bg-lime/10 text-lime", aviso: "bg-sun/15 text-sun", mal: "bg-coral/10 text-coral" } as const;
const CADA_MS = 30_000;

export default function Operacion() {
  const t = useT();
  const [d, setD] = useState<EstadoOperacion | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(
    () =>
      api<EstadoOperacion>("/api/admin/operacion").then(
        (r) => {
          setD(r);
          setError("");
        },
        (e: Error) => setError(e.message),
      ),
    [],
  );

  function actualizar() {
    setCargando(true);
    void cargar().finally(() => setCargando(false));
  }

  useEffect(() => {
    void cargar();
    const t = setInterval(() => document.visibilityState === "visible" && void cargar(), CADA_MS);
    return () => clearInterval(t);
  }, [cargar]);

  if (!d) return error ? <Alerta tipo="error">{t(error)}</Alerta> : <Spinner className="h-6 w-6 text-ink/40" />;
  const l = d.lector;
  const e = LECTOR[l.estado];

  return (
    <div className="space-y-6">
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      <Tarjeta
        titulo={t("Lector de la red")}
        accion={
          <Boton variant="ghost" className="px-0" disabled={cargando} onClick={actualizar}>
            {cargando && <Spinner />}{" "}{t("Actualizar")}</Boton>
        }
      >
        <p className="flex items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${TONO[e.tono]}`}>{t(e.txt)}</span>
          <span className="text-sm text-ink/70">
            {l.estado === "detenido" && t("No avanzó en más de 5 minutos: revisa el proceso del lector.")}
            {l.estado === "atrasado" && t("Está leyendo, pero va detrás de la red. Los movimientos llegan con demora.")}
            {l.estado === "al_dia" && t("Los movimientos llegan a las cuentas al instante.")}
            {l.estado === "sin_datos" && t("El lector todavía no corrió nunca.")}
          </span>
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <Dato label={t("Atraso")} valor={l.segundosDeAtraso === null ? t("Sin dato") : segundosATexto(l.segundosDeAtraso)} sub={l.atraso === null ? t("Sin respuesta de la red") : t("{0} ledgers", { 0: l.atraso })} />
          <Dato label={t("Último avance")} valor={l.segundosSinAvanzar === null ? t("Nunca") : t("hace {0}", { 0: segundosATexto(l.segundosSinAvanzar) })} sub={fecha(l.actualizado)} />
          <Dato label={t("Ledger leído")} valor={l.ledger ?? "—"} />
          <Dato label={t("Ledger de la red")} valor={l.ultimoLedgerRed ?? "—"} />
        </div>
      </Tarjeta>

      <Tarjeta titulo={t("Envíos sin resolver")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Dato label={t("Pendientes")} valor={d.envios.pendientes} sub={t("Firmados o por firmar, esperando a la red")} />
          <Dato
            label={t("Vencidos sin resolver")}
            valor={<span className={d.envios.vencidosSinResolver > 0 ? "text-coral" : undefined}>{t(d.envios.vencidosSinResolver)}</span>}
            sub={t("Si crece, el lector no está confirmando")}
          />
        </div>
      </Tarjeta>
    </div>
  );
}
