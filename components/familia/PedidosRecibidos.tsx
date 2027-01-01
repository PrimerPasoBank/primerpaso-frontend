"use client";
import { useT } from "@/lib/idioma/idioma";
// "Te pidieron dinero": los pedidos que siguen por pagar. Pagar abre el mismo
// flujo que un cobro (se firma con la passkey); rechazar pide un motivo
// opcional y avisa a quien pidió.
import Link from "next/link";
import { useState } from "react";
import { Boton } from "@/components/comun/ui";
import RechazarPedido from "@/components/familia/RechazarPedido";
import { etiquetaDePedido, montoDePedido, porPagar, type Pedido } from "@/lib/familia/familia";

export default function PedidosRecibidos({ lista, alCambiar }: { lista: Pedido[]; alCambiar: () => Promise<unknown> }) {
  const t = useT();
  const [rechazando, setRechazando] = useState<Pedido | null>(null);
  const ahora = new Date();
  const pendientes = porPagar(lista, ahora);
  if (pendientes.length === 0) return null;

  return (
    <section aria-labelledby="te-pidieron" className="rounded-3xl border border-sun/40 bg-sun/10 p-6 sm:p-8">
      <h2 id="te-pidieron" className="font-display text-lg font-bold text-ink">{t("Te pidieron dinero")}</h2>
      <ul className="mt-4 divide-y divide-sun/30">
        {pendientes.map((p) => (
          <li key={p.codigo} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">
                {p.de.nombre} · <span className="tabular-nums">{t(montoDePedido(p))}</span>
              </p>
              <p className="truncate text-sm text-ink/70">
                {t(p.concepto)} · {t(etiquetaDePedido(p, ahora).txt.replace("Esperando · ", ""))}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                href={`/pagar/${p.codigo}`}
                className="inline-flex min-h-11 items-center rounded-full bg-brandink px-5 text-sm font-semibold text-white hover:opacity-90"
              >{t("Pagar")}</Link>
              <Boton variant="secondary" className="min-h-11" aria-label={t("Rechazar el pedido de {0}", { 0: p.de.nombre })} onClick={() => setRechazando(p)}>
                {t("Rechazar")}
              </Boton>
            </div>
          </li>
        ))}
      </ul>
      {rechazando && <RechazarPedido pedido={rechazando} alRechazar={alCambiar} onCerrar={() => setRechazando(null)} />}
    </section>
  );
}
