"use client";

import { useT } from "@/lib/idioma/idioma";
import Image from "next/image";

const PALABRAS = "Ahorra · Aparta · Recibe · Paga · Recupera · Construye historial · ";

function Foto({ src, alt, foco, titulo, texto }: { src: string; alt: string; foco: string; titulo: string; texto: string }) {
  const t = useT();
  return (
    <div className="relative h-[440px] sm:h-[560px] overflow-hidden rounded-[2.25rem] bg-ink">
      <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 33vw, 95vw" className={`object-cover ${foco}`} />
      <div className="absolute inset-x-5 bottom-5 rounded-3xl bg-white p-6">
        <h3 className="text-[28px] font-bold leading-tight">{t(titulo)}</h3>
        <p className="mt-2 leading-relaxed text-[#3d4463]">{t(texto)}</p>
      </div>
    </div>
  );
}

export default function VidaDeU() {
  const t = useT();
  return (
    <>
      <div aria-hidden="true" className="overflow-hidden whitespace-nowrap bg-accent py-5">
        <div className="cinta inline-block font-display text-2xl font-bold uppercase">
          <span>{t(PALABRAS).repeat(2)}</span>
          <span>{t(PALABRAS).repeat(2)}</span>
        </div>
      </div>

      <section className="mx-auto max-w-[1240px] px-4 pt-14 sm:px-6 sm:pt-24 lg:pt-32">
        <h2 className="text-[clamp(2.75rem,6vw,5.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.04em]">
          {t("Hecho para")}
          <br />
          <span className="text-brandink">{t("tu vida de U.")}</span>
        </h2>
        <div className="mt-14 grid gap-5 lg:grid-cols-3">
          <Foto src="/landing/gradas.jpg" alt={t("Joven revisando su celular sentada en unas gradas")} foco="object-[50%_40%]" titulo={t("Desde tu celular")} texto={t("Pide, paga y mira tu avance donde estés.")} />

          <div className="flex h-[560px] justify-center overflow-hidden rounded-[2.25rem] bg-brand pt-10">
            <div className="sube flex h-[650px] w-80 max-w-[90%] flex-col gap-4 rounded-[3.25rem] border-[10px] border-ink bg-white px-5 py-6 shadow-2xl">
              <div aria-hidden="true" className="mx-auto -mt-3.5 h-[22px] w-24 shrink-0 rounded-full bg-ink" />
              <div className="text-center">
                <p className="text-[13px] font-semibold text-[#565d7a]">{t("Préstamo disponible")}</p>
                <p className="mt-1 font-display text-5xl font-bold tracking-tight">$ 1.000</p>
              </div>
              <div className="rounded-3xl bg-[#f4f6fe] p-4 text-[13px] font-semibold">
                <div className="flex justify-between">
                  <span>{t("Garantía liberada")}</span>
                  <span>375 / 1.250</span>
                </div>
                <div className="mt-3 h-2.5 rounded-full bg-line">
                  <div className="h-2.5 w-[30%] rounded-full bg-brand" />
                </div>
              </div>
              <ul className="divide-y divide-line rounded-3xl bg-[#f4f6fe] px-4 text-sm">
                {[1, 2, 3].map((n) => (
                  <li key={n} className="flex justify-between py-3.5">
                    <span className="font-semibold">{t("Cuota {n} pagada", { n })}</span>
                    <span className="font-bold text-brandink">+125</span>
                  </li>
                ))}
              </ul>
              <p className="mt-auto rounded-full bg-ink p-4 text-center text-sm font-bold text-white">{t("Pagar cuota 4")}</p>
            </div>
          </div>

          <Foto src="/landing/audifonos.jpg" alt={t("Joven con audífonos sonriendo mientras mira su celular")} foco="object-[45%_40%]" titulo={t("Ves cada liberación")} texto={t("Cada cuota pagada te devuelve parte de tu garantía.")} />
        </div>
      </section>
    </>
  );
}
