"use client";
// Rechazar un pedido de dinero con un motivo opcional: se elige uno sugerido o
// se escribe otro. Quien pidió lo lee en su aviso. Es un <dialog> nativo, igual
// que Confirmar: atrapa el foco, se cierra con Escape y devuelve el foco.
import { useEffect, useRef, useState } from "react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { useT } from "@/lib/idioma/idioma";
import { MAXIMO_MOTIVO, MOTIVOS_SUGERIDOS, montoDePedido, motivoParaEnviar, type Pedido } from "@/lib/familia/familia";

type Props = { pedido: Pedido; alRechazar: () => Promise<unknown>; onCerrar: () => void };

export default function RechazarPedido({ pedido, alRechazar, onCerrar }: Props) {
  const t = useT();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function rechazar() {
    setError("");
    setOcupado(true);
    try {
      const texto = motivoParaEnviar(motivo);
      await api(`/api/familia/pedidos/${pedido.codigo}/rechazar`, texto ? { motivo: texto } : {});
      await alRechazar();
      dialogo.current?.close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <dialog
      ref={dialogo}
      onClose={onCerrar}
      aria-labelledby="rechazar-titulo"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-ink backdrop:bg-ink/40"
    >
      <h2 id="rechazar-titulo" className="font-display text-lg font-bold">
        {t("¿Rechazar el pedido de {0}?", { 0: pedido.de.nombre })}
      </h2>
      <p className="mt-2 text-ink/70">
        {t(pedido.concepto)} · <span className="tabular-nums">{t(montoDePedido(pedido))}</span>
      </p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void rechazar();
        }}
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("Motivos sugeridos")}>
          {MOTIVOS_SUGERIDOS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={motivo === m}
              onClick={() => setMotivo(m)}
              className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${motivo === m ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-cream"}`}
            >
              {t(m)}
            </button>
          ))}
        </div>
        <Campo label={t("Motivo (opcional)")} htmlFor="motivo-rechazo" hint={t("Lo lee {0} en su aviso.", { 0: pedido.de.nombre })}>
          <input
            id="motivo-rechazo"
            className={`${inputClase} min-h-12`}
            value={motivo}
            maxLength={MAXIMO_MOTIVO}
            onChange={(e) => setMotivo(e.target.value)}
          />
        </Campo>
        {error && <Alerta tipo="error">{t(error)}</Alerta>}
        <div className="flex flex-col gap-2">
          <Boton type="submit" variant="coral" className="min-h-12 w-full" disabled={ocupado}>
            {ocupado && <Spinner />} {t("Rechazar pedido")}
          </Boton>
          <Boton type="button" variant="ghost" className="min-h-12 w-full" disabled={ocupado} onClick={() => dialogo.current?.close()}>
            {t("Volver")}
          </Boton>
        </div>
      </form>
    </dialog>
  );
}
