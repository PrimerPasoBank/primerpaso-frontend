"use client";
// Cuántos cobros abiertos puede tener cada cliente a la vez. Frena el spam de
// enlaces de cobro; el backend deja el cambio en la auditoría.
import { useEffect, useState } from "react";
import { Alerta, Boton, Campo, Spinner, inputClase } from "@/components/comun/ui";
import { Tarjeta } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { revisarMaximo } from "@/lib/cobros/maximo";

export default function MaximoCobros() {
  const [actual, setActual] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [msg, setMsg] = useState<{ tipo: "error" | "success"; t: string } | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api<{ maximo: number }>("/api/admin/maximo-cobros").then(
      (r) => {
        setActual(r.maximo);
        setTexto(String(r.maximo));
      },
      (e) => setMsg({ tipo: "error", t: (e as Error).message }),
    );
  }, []);

  const leido = revisarMaximo(texto);
  const cambio = leido.ok && leido.maximo !== actual;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!leido.ok) return;
    if (!window.confirm(`¿Cada cliente podrá tener hasta ${leido.maximo} cobros abiertos a la vez?`)) return;
    setMsg(null);
    setGuardando(true);
    try {
      const r = await api<{ maximo: number }>("/api/admin/maximo-cobros", { maximo: leido.maximo }, "PUT");
      setActual(r.maximo);
      setMsg({ tipo: "success", t: "Máximo guardado. Rige en menos de un minuto; los cobros ya abiertos siguen abiertos." });
    } catch (err) {
      setMsg({ tipo: "error", t: (err as Error).message });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Tarjeta titulo="Cobros abiertos por persona">
      {actual === null && !msg && <Spinner className="h-6 w-6 text-ink/40" />}
      {actual !== null && (
        <form onSubmit={guardar} className="grid gap-4 sm:grid-cols-3">
          <p className="text-sm text-ink/60 sm:col-span-3">
            Cuántos cobros sin pagar puede tener cada cliente a la vez. Al llegar al máximo, tiene que esperar a que le paguen o cancelar
            alguno para crear otro.
          </p>
          <Campo label="Cobros abiertos a la vez" htmlFor="maximo-cobros" error={leido.ok ? undefined : leido.error || undefined}>
            <input id="maximo-cobros" inputMode="numeric" className={inputClase} value={texto} onChange={(e) => setTexto(e.target.value)} />
          </Campo>
          {msg && (
            <div className="sm:col-span-3">
              <Alerta tipo={msg.tipo}>{msg.t}</Alerta>
            </div>
          )}
          <div className="sm:col-span-3">
            <Boton type="submit" disabled={!cambio || guardando}>
              {guardando && <Spinner />} Guardar máximo
            </Boton>
          </div>
        </form>
      )}
      {actual === null && msg && <Alerta tipo={msg.tipo}>{msg.t}</Alerta>}
    </Tarjeta>
  );
}
