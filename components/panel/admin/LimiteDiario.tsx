"use client";
// Límite de envío por persona en 24 horas (anti-fraude). Lo ve cada cliente
// cuando lo alcanza; el backend deja el cambio en la auditoría.
import { useEffect, useState } from "react";
import { Alerta, Boton, Campo, Spinner, inputClase } from "@/components/comun/ui";
import { Tarjeta } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { dinero } from "@/lib/pagos/montos";
import { revisarMonto } from "@/lib/pagos/enviar";

export default function LimiteDiario() {
  const [actual, setActual] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api<{ usd: number }>("/api/admin/limite-diario").then(
      (r) => {
        setActual(r.usd);
        setTexto(String(r.usd).replace(".", ","));
      },
      (e) => setMsg({ tipo: "error", t: (e as Error).message }),
    );
  }, []);

  const leido = revisarMonto(texto, null);
  const usd = leido.ok ? Number(texto.replace(",", ".")) : null;
  const cambio = usd !== null && usd !== actual;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!leido.ok || usd === null) return;
    if (!window.confirm(`¿Cada cliente podrá enviar hasta ${dinero(leido.stroops)} cada 24 horas?`)) return;
    setMsg(null);
    setGuardando(true);
    try {
      const r = await api<{ usd: number }>("/api/admin/limite-diario", { usd }, "PUT");
      setActual(r.usd);
      setMsg({ tipo: "success", t: "Límite guardado. Rige en menos de un minuto." });
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Tarjeta titulo="Límite de envío por día">
      {actual === null && !msg && <Spinner className="h-6 w-6 text-ink/40" />}
      {actual !== null && (
        <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-3">
          <p className="text-sm text-ink/60 sm:col-span-3">
            Cada cliente puede enviar hasta este monto en 24 horas (cuenta lo confirmado y lo que está en camino). Si roban una sesión, no se
            puede vaciar la cuenta de golpe.
          </p>
          <Campo label="Dólares por persona cada 24 horas" htmlFor="limite-diario" error={texto && !leido.ok ? leido.error || "Escribe un monto" : undefined}>
            <input id="limite-diario" inputMode="decimal" className={inputClase} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </Campo>
          {msg && (
            <div className="sm:col-span-3">
              <Alerta tipo={msg.tipo}>{msg.t}</Alerta>
            </div>
          )}
          <div className="sm:col-span-3">
            <Boton type="submit" disabled={!cambio || guardando}>
              {guardando && <Spinner />} Guardar límite
            </Boton>
          </div>
        </form>
      )}
      {actual === null && msg && <Alerta tipo={msg.tipo}>{msg.t}</Alerta>}
    </Tarjeta>
  );
}
