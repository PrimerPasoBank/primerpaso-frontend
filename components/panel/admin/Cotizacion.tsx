"use client";
import { useT } from "@/lib/idioma/idioma";
// Cotización USD→Bs que ven los clientes junto a su saldo. Es solo informativa
// (ningún monto se mueve con ella), pero la ven todos: se pide confirmar y el
// backend deja el cambio en la auditoría con la cifra anterior.
import { useEffect, useState } from "react";
import { Alerta, Boton, Campo, Spinner, inputClase } from "@/components/comun/ui";
import { Tarjeta } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { olvidarConsultas } from "@/lib/comun/consulta";
import { aproximadoBs, leerTasa, tasaTexto, type Cotizacion as TCotizacion } from "@/lib/negocio/cotizacion";

const CIEN_USD = 1_000_000_000n;

const fecha = (iso: string) => new Intl.DateTimeFormat("es-BO", { dateStyle: "medium", timeStyle: "short", hourCycle: "h23" }).format(new Date(iso));

export default function Cotizacion() {
  const t = useT();
  const [actual, setActual] = useState<TCotizacion | null>(null);
  const [tasa, setTasa] = useState("");
  const [fuente, setFuente] = useState("");
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api<{ cotizacion: TCotizacion }>("/api/cotizacion").then(
      ({ cotizacion }) => {
        setActual(cotizacion);
        setTasa(tasaTexto(cotizacion.bobPorUsd));
        setFuente(cotizacion.fuente);
      },
      (e) => setMsg({ tipo: "error", t: (e as Error).message }),
    );
  }, []);

  const leida = leerTasa(tasa);
  const cambio = actual && leida.ok && (Number(leida.tasa) !== Number(actual.bobPorUsd) || fuente.trim() !== actual.fuente);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!leida.ok || !actual) return;
    if (!window.confirm(`¿Mostrar a todos los clientes Bs ${tasaTexto(leida.tasa)} por dólar?`)) return;
    setMsg(null);
    setGuardando(true);
    try {
      const r = await api<{ cotizacion: TCotizacion }>("/api/cotizacion", { bobPorUsd: leida.tasa, fuente: fuente.trim() }, "PUT");
      setActual(r.cotizacion);
      olvidarConsultas();
      setMsg({ tipo: "success", t: "Cotización guardada. Los clientes la ven en hasta 5 minutos." });
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Tarjeta titulo={t("Cotización en bolivianos")}>
      {!actual && !msg && <Spinner className="h-6 w-6 text-ink/40" />}
      {actual && (
        <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-3">
          <p className="text-sm text-ink/60 sm:col-span-3">{t("Ahora:")}{" "}<strong className="text-ink">{t("Bs {0}", { 0: tasaTexto(actual.bobPorUsd) })}</strong>{" "}{t("por dólar")}{actual.actualizada && t(", desde el {0}", { 0: fecha(actual.actualizada) })}{t(". Solo se muestra junto al saldo; ningún envío ni crédito la usa.")}</p>
          <Campo label={t("Bs por dólar")} htmlFor="bob-por-usd" error={tasa && !leida.ok ? leida.error : undefined}>
            <input id="bob-por-usd" inputMode="decimal" className={inputClase} value={tasa} onChange={(e) => setTasa(e.target.value)} />
          </Campo>
          <div className="sm:col-span-2">
            <Campo label={t("Fuente")} htmlFor="bob-fuente" hint={t("Se muestra al pasar el cursor sobre la cotización")}>
              <input id="bob-fuente" maxLength={120} className={inputClase} value={fuente} onChange={(e) => setFuente(e.target.value)} />
            </Campo>
          </div>
          {leida.ok && (
            <p className="text-sm text-ink/60 sm:col-span-3">{t("Un saldo de $ 100 se verá como")}{" "}<strong className="text-ink">{t(aproximadoBs(CIEN_USD, { bobPorUsd: leida.tasa }))}</strong>.
            </p>
          )}
          {msg && (
            <div className="sm:col-span-3">
              <Alerta tipo={msg.tipo}>{t(msg.t)}</Alerta>
            </div>
          )}
          <div className="sm:col-span-3">
            <Boton type="submit" disabled={!cambio || guardando}>
              {guardando && <Spinner />}{" "}{t("Guardar cotización")}</Boton>
          </div>
        </form>
      )}
      {!actual && msg && <Alerta tipo={msg.tipo}>{t(msg.t)}</Alerta>}
    </Tarjeta>
  );
}
