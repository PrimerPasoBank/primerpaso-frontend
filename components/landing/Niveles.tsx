"use client";

import { T, useT } from "@/lib/idioma/idioma";
import Link from "next/link";

const NIVELES = [
  { titulo: "Garantía", texto: "Apartas tu ahorro.", clase: "lg:min-h-[220px] bg-[#0d1438] text-white" },
  { titulo: "Préstamo", texto: "Recibes hasta el 80%.", clase: "lg:min-h-[290px] bg-[#0b1f8a] text-white" },
  { titulo: "Historial", texto: "Cada cuota pagada suma.", clase: "lg:min-h-[360px] bg-brand text-white" },
  { titulo: "Credencial", texto: "Buen pagador verificable.", clase: "lg:min-h-[430px] bg-accent text-ink" },
];

export default function Niveles() {
  const t = useT();
  return (
    <section id="avance" className="mt-14 scroll-mt-10 sm:mt-24 bg-[radial-gradient(circle_at_50%_40%,#1f2a60,#050920_75%)] px-4 py-14 text-center text-white sm:px-6 sm:py-24 lg:mt-32">
      <h2 className="text-[clamp(2.5rem,5vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.035em]"><T>Sube de nivel tu historial</T></h2>
      <p className="mx-auto mt-4 max-w-lg text-lg font-semibold leading-relaxed">
        <T>De tu primer depósito a una credencial que cualquiera puede verificar. Sube un escalón a la vez.</T>
      </p>
      <Link href="/registro" className="mt-6 inline-block rounded-full bg-white px-8 py-4 font-semibold text-ink">
        <T>Empezar</T>
      </Link>
      <ol className="mx-auto mt-16 grid max-w-[1100px] items-end gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
        {NIVELES.map((n, i) => (
          <li key={n.titulo} className={`flex min-h-[150px] flex-col justify-between gap-3 sm:min-h-[220px] sm:gap-8 rounded-3xl p-6 ${n.clase}`}>
            <span className="font-display text-6xl font-bold leading-none">{i + 1}</span>
            <div>
              <h3 className="text-[26px] font-bold"><T>{t(n.titulo)}</T></h3>
              <p className="mt-2 font-medium"><T>{t(n.texto)}</T></p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
