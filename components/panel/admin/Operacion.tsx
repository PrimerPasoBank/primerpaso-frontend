"use client";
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

  if (!d) return error ? <Alerta tipo="error">{error}</Alerta> : <Spinner className="h-6 w-6 text-ink/40" />;
  const l = d.lector;
  const e = LECTOR[l.estado];

  return (
    <div className="space-y-6">
      {error && <Alerta tipo="error">{error}</Alerta>}
      <Tarjeta
        titulo="Lector de la red"
        accion={
          <Boton variant="ghost" className="px-0" disabled={cargando} onClick={actualizar}>
            {cargando && <Spinner />} Actualizar
          </Boton>
        }
      >
        <p className="flex items-center gap-3">
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${TONO[e.tono]}`}>{e.txt}</span>
          <span className="text-sm text-ink/70">
            {l.estado === "detenido" && "No avanzó en más de 5 minutos: revisa el proceso del lector."}
            {l.estado === "atrasado" && "Está leyendo, pero va detrás de la red. Los movimientos llegan con demora."}
            {l.estado === "al_dia" && "Los movimientos llegan a las cuentas al instante."}
            {l.estado === "sin_datos" && "El lector todavía no corrió nunca."}
          </span>
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <Dato label="Atraso" valor={l.segundosDeAtraso === null ? "Sin dato" : segundosATexto(l.segundosDeAtraso)} sub={l.atraso === null ? "Sin respuesta de la red" : `${l.atraso} ledgers`} />
          <Dato label="Último avance" valor={l.segundosSinAvanzar === null ? "Nunca" : `hace ${segundosATexto(l.segundosSinAvanzar)}`} sub={fecha(l.actualizado)} />
          <Dato label="Ledger leído" valor={l.ledger ?? "—"} />
          <Dato label="Ledger de la red" valor={l.ultimoLedgerRed ?? "—"} />
        </div>
      </Tarjeta>

      <Tarjeta titulo="Envíos sin resolver">
        <div className="grid gap-4 sm:grid-cols-2">
          <Dato label="Pendientes" valor={d.envios.pendientes} sub="Firmados o por firmar, esperando a la red" />
          <Dato
            label="Vencidos sin resolver"
            valor={<span className={d.envios.vencidosSinResolver > 0 ? "text-coral" : undefined}>{d.envios.vencidosSinResolver}</span>}
            sub="Si crece, el lector no está confirmando"
          />
        </div>
      </Tarjeta>
    </div>
  );
}
