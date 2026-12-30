"use client";
// Cartel para imprimir el QR de un cobro (tamaño de mostrador): en la
// pantalla no se ve; al imprimir es lo único que sale (ver .nb-solo-impresion
// en globals.css). Lleva lo que necesita quien lo escanea: por qué, cuánto y
// a quién le paga, y el enlace escrito por si la cámara no lo lee.
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import Logo from "@/components/comun/Logo";
import { useT } from "@/lib/idioma/idioma";
import { montoDeCobro, type Cobro } from "@/lib/cobros/cobro";

export default function CartelCobro({ cobro, url }: { cobro: Cobro; url: string }) {
  const t = useT();
  if (typeof document === "undefined") return null;
  return createPortal(
    <section aria-label={t("Cartel para imprimir")} className="nb-solo-impresion flex-col items-center gap-6 p-10 text-center text-ink">
      <Logo />
      <p className="font-display text-4xl font-bold">{t("Escanea para pagar")}</p>
      <QRCodeSVG value={url} size={340} marginSize={2} title={t("QR para pagar “{0}”: {1}", { 0: t(cobro.concepto), 1: url })} />
      <div>
        <p className="font-display text-3xl font-bold">{t(cobro.concepto)}</p>
        <p className="mt-2 font-display text-5xl font-bold tabular-nums">{t(montoDeCobro(cobro))}</p>
        <p className="mt-3 text-xl">
          {cobro.cobrador.nombre} · @{cobro.cobrador.handle}
        </p>
      </div>
      <p className="font-mono text-base">{url}</p>
      <p className="text-base">{t("Pagas con tu cuenta de PrimerPaso, sin costo.")}</p>
    </section>,
    document.body,
  );
}
