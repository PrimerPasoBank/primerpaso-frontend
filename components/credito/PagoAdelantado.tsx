"use client";
// Pagar todo el crédito hoy: primero se cotiza (GET /api/loans/adelanto) y se
// muestra el total y el ahorro; recién al confirmar se firma ese monto exacto.
import { useId, useState } from "react";
import { useT } from "@/lib/idioma/idioma";
import { api, firmarYEnviar } from "@/lib/comun/cliente";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { dolares } from "@/components/panel/comunes";

type Adelanto = { capital: number; interes: number; total: number; ahorro: number };

export default function PagoAdelantado({
  loanId,
  ocupado,
  onPagado,
}: {
  loanId: number;
  /** Otro pago o una actualización en curso: no se puede pagar a la vez. */
  ocupado: boolean;
  onPagado: (r: { hash?: string; link?: string }) => void;
}) {
  const t = useT();
  const titulo = useId();
  const [adelanto, setAdelanto] = useState<Adelanto | null>(null);
  const [cargando, setCargando] = useState<"" | "cotizar" | "pagar">("");
  const [error, setError] = useState("");

  async function cotizar() {
    setError("");
    setCargando("cotizar");
    try {
      setAdelanto((await api<{ adelanto: Adelanto }>(`/api/loans/adelanto?loanId=${loanId}`)).adelanto);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando("");
    }
  }

  async function pagar() {
    if (!adelanto) return;
    setError("");
    setCargando("pagar");
    try {
      const r = await firmarYEnviar("/api/payments/prepare", "/api/payments/submit", {
        loanId,
        principalUsd: adelanto.capital,
        interestUsd: adelanto.interes,
      });
      setAdelanto(null);
      onPagado(r);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setCargando("");
    }
  }

  if (!adelanto) {
    return (
      <div className="mt-4">
        <Boton variant="secondary" onClick={cotizar} disabled={!!cargando || ocupado}>
          {cargando === "cotizar" && <Spinner />}{" "}{t("¿Cuánto cuesta pagar todo hoy?")}</Boton>
        {error && <div className="mt-3"><Alerta tipo="error">{t(error)}</Alerta></div>}
      </div>
    );
  }

  return (
    <section aria-labelledby={titulo} className="mt-4 rounded-xl border border-line p-4">
      <h3 id={titulo} className="font-bold text-ink">{t("Pagar todo hoy")}</h3>
      <p className="mt-1 text-sm text-ink/80">
        {t("Pagas {0} hoy: {1} de capital y {2} de interés de este mes.", { 0: dolares(adelanto.total), 1: dolares(adelanto.capital), 2: dolares(adelanto.interes) })}
      </p>
      {adelanto.ahorro > 0 && (
        <p className="mt-1 text-sm font-semibold text-brandink">{t("Te ahorras {0} de interés de los meses que faltan.", { 0: dolares(adelanto.ahorro) })}</p>
      )}
      <p className="mt-1 text-xs text-ink/60">{t("La garantía vuelve completa a quien la puso y el crédito queda pagado.")}</p>
      {error && <div className="mt-3"><Alerta tipo="error">{t(error)}</Alerta></div>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton onClick={pagar} disabled={!!cargando || ocupado}>
          {cargando === "pagar" && <Spinner />}{" "}{t("Pagar todo: {0}", { 0: dolares(adelanto.total) })}</Boton>
        <Boton variant="secondary" onClick={() => setAdelanto(null)} disabled={cargando === "pagar"}>{t("Ahora no")}</Boton>
      </div>
    </section>
  );
}
