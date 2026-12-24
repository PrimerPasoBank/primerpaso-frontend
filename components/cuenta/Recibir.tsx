"use client";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";

export default function Recibir({ handle, direccion }: { handle: string; direccion: string }) {
  return (
    <>
      <Encabezado titulo="Recibir" detalle="Quien tenga cuenta te envía con tu usuario. Desde otra app, usa tu dirección." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="nb-card p-8">
          <h2 className="font-display text-lg font-bold text-ink">Tu usuario</h2>
          <p className="mt-1 text-sm text-ink/60">Para recibir de otra cuenta de PrimerPaso, al instante y sin costo.</p>
          <p className="mt-6 break-all font-display text-4xl font-bold text-ink">@{handle}</p>
          <div className="mt-6 flex">
            <BotonCopiar texto={`@${handle}`}>Copiar mi usuario</BotonCopiar>
          </div>
        </section>

        <section className="nb-card p-8">
          <h2 className="font-display text-lg font-bold text-ink">Desde otra app o exchange</h2>
          <p className="mt-1 text-sm text-ink/70">
            Envía solo <strong>USDC por la red Stellar</strong> a esta dirección. Si usas otra moneda o red, el dinero se puede perder.
          </p>
          <p className="mt-6 break-all rounded-xl bg-cream p-4 font-mono text-sm text-ink">{direccion}</p>
          <div className="mt-4 flex">
            <BotonCopiar texto={direccion}>Copiar dirección</BotonCopiar>
          </div>
        </section>
      </div>
    </>
  );
}
