"use client";
// Quien administra pone, cambia o quita cuánto puede pedir un miembro al mes.
// Cuentan los pedidos abiertos y los pagados desde el 1 del mes; al llegar al
// tope, la persona ya no puede pedir hasta el mes siguiente.
import { useState } from "react";
import { Alerta, Boton, inputClase, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import { stroopsATexto } from "@/lib/pagos/montos";
import type { MiembroFamilia, MiFamilia } from "@/lib/familia/familia";

export default function LimiteMiembro({ m, alCambiar }: { m: MiembroFamilia; alCambiar: (f: MiFamilia) => void }) {
  const t = useT();
  const [abierto, setAbierto] = useState(false);
  const [monto, setMonto] = useState(m.limite ? stroopsATexto(BigInt(m.limite)) : "");
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");

  async function guardar(limite: string | null) {
    setError("");
    setOcupado(limite === null ? "quitar" : "guardar");
    try {
      alCambiar(await api<MiFamilia>(`/api/familia/miembros/${m.id}`, { limite }, "PUT"));
      setAbierto(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado("");
    }
  }

  if (!abierto) {
    return (
      <Boton variant="ghost" className="min-h-11 px-0! text-sm text-ink/60" aria-label={t("Límite para pedir de {0}", { 0: m.nombre })} onClick={() => setAbierto(true)}>
        {m.limite ? t("Cambiar límite") : t("Poner límite")}
      </Boton>
    );
  }

  return (
    <form
      className="mt-2 w-full rounded-2xl bg-cream p-4"
      aria-label={t("Límite para pedir de {0}", { 0: m.nombre })}
      onSubmit={(e) => {
        e.preventDefault();
        void guardar(monto);
      }}
    >
      <label htmlFor={`limite-${m.id}`} className="text-sm font-semibold text-ink">
        {t("¿Cuánto puede pedir {0} al mes?", { 0: m.nombre })}
      </label>
      <div className="mt-2 flex items-center gap-2">
        <span className="font-bold text-ink/50" aria-hidden="true">
          $
        </span>
        <input
          id={`limite-${m.id}`}
          inputMode="decimal"
          autoComplete="off"
          className={`${inputClase} min-h-12 tabular-nums`}
          value={monto}
          onChange={(e) => setMonto(e.target.value.replace(/[^\d.,]/g, ""))}
          placeholder="0,00"
          required
        />
      </div>
      <p className="mt-1 text-xs text-ink/60">{t("Se renueva el 1 de cada mes. No limita lo que le envían.")}</p>
      {error && (
        <div className="mt-3">
          <Alerta tipo="error">{t(error)}</Alerta>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton type="submit" className="min-h-11" disabled={ocupado !== "" || !monto.trim()}>
          {ocupado === "guardar" && <Spinner />} {t("Guardar límite")}
        </Boton>
        {m.limite && (
          <Boton type="button" variant="secondary" className="min-h-11" disabled={ocupado !== ""} onClick={() => void guardar(null)}>
            {ocupado === "quitar" && <Spinner />} {t("Quitar límite")}
          </Boton>
        )}
        <Boton type="button" variant="ghost" className="min-h-11" disabled={ocupado !== ""} onClick={() => setAbierto(false)}>
          {t("Cancelar")}
        </Boton>
      </div>
    </form>
  );
}
