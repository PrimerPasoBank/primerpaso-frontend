"use client";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";

export default function Recibir({ handle, direccion }: { handle: string; direccion: string }) {
  return (
    <>
      <Encabezado titulo="Recibir" />
      <section className="nb-card p-6 text-center">
        <p className="text-sm text-ink/60">Comparte tu usuario</p>
        <p className="mt-2 break-all text-2xl font-bold text-ink">@{handle}</p>
        <div className="mt-5">
          <BotonCopiar texto={`@${handle}`}>Copiar mi usuario</BotonCopiar>
        </div>
      </section>

      <details className="nb-card mt-4 p-5">
        <summary className="cursor-pointer py-2.5 font-semibold text-ink">Recibir desde otra app</summary>
        <p className="mt-2 text-sm text-ink/70">
          Envía solo <strong>USDC por la red Stellar</strong> a esta dirección. Si usas otra moneda o red, el dinero se puede perder.
        </p>
        <p className="mt-3 break-all rounded-xl bg-cream p-3 font-mono text-sm text-ink">{direccion}</p>
        <div className="mt-3">
          <BotonCopiar texto={direccion}>Copiar dirección</BotonCopiar>
        </div>
      </details>
    </>
  );
}
