"use client";
import { useT } from "@/lib/idioma/idioma";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";

export default function Recibir({ handle, direccion }: { handle: string; direccion: string }) {
  const t = useT();
  return (
    <>
      <Encabezado titulo={SECCIONES.recibir.nombre} detalle={t(SECCIONES.recibir.detalle)} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="nb-card p-8">
          <h2 className="font-display text-lg font-bold text-ink">{t("Tu usuario")}</h2>
          <p className="mt-1 text-sm text-ink/60">{t("Te llega al instante y sin costo.")}</p>
          <p className="mt-6 break-all font-display text-4xl font-bold text-ink">@{handle}</p>
          <div className="mt-6 flex">
            <BotonCopiar texto={`@${handle}`}>{t("Copiar mi usuario")}</BotonCopiar>
          </div>
        </section>

        <section className="nb-card p-8">
          <h2 className="font-display text-lg font-bold text-ink">{t("Desde otra app")}</h2>
          <p className="mt-1 text-sm text-ink/70">{t("En la otra app, elige la moneda")}{" "}<strong>{t("USDC")}</strong>{" "}{t("y la red")}{" "}<strong>{t("Stellar")}</strong>{t(": así se llaman allí los dólares que recibes aquí. Con otra moneda o red, el dinero se puede perder.")}</p>
          <p className="mt-6 break-all rounded-xl bg-cream p-4 font-mono text-sm text-ink">{direccion}</p>
          <div className="mt-4 flex">
            <BotonCopiar texto={direccion}>{t("Copiar mi dirección")}</BotonCopiar>
          </div>
        </section>
      </div>
    </>
  );
}
