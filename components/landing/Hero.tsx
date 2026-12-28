"use client";
import { useT } from "@/lib/idioma/idioma";

import { useState } from "react";
import Image from "next/image";

const DESTINOS = [
  { nombre: "Matrícula", etiqueta: "Para tu matrícula", ejemplo: "$ 1.000", foto: "/landing/aula.jpg", alt: "Estudiantes conversando en un aula", foco: "object-[50%_60%]" },
  { nombre: "Equipo", etiqueta: "Para tu laptop", ejemplo: "$ 600", foto: "/landing/equipo.jpg", alt: "Grupo de jóvenes riendo frente a sus laptops", foco: "object-[50%_60%]" },
  { nombre: "Emprender", etiqueta: "Para tu proyecto", ejemplo: "$ 800", foto: "/landing/emprender.jpg", alt: "Persona sonriendo mientras mira su celular", foco: "object-[50%_30%]" },
];

export default function Hero() {
  const [i, setI] = useState(0);
  const d = DESTINOS[i];
  const t = useT();
  return (
    <section className="relative isolate flex min-h-[680px] flex-col items-center justify-between gap-10 overflow-hidden bg-ink px-6 pb-10 pt-14 text-center text-white sm:min-h-[800px]">
      <Image src={d.foto} alt={t(d.alt)} fill preload={i === 0} sizes="100vw" className={`-z-20 object-cover ${d.foco}`} />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[#060c34]/60" />

      <div className="max-w-5xl">
        <h1 className="text-[clamp(2.5rem,5.4vw,4.75rem)] font-bold leading-[1.05] tracking-[-0.035em]">
          {t("Tu ahorro abre tu primer crédito")}
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-xl font-semibold leading-snug">
          {t("Recibe hasta el 80% de tu garantía en dólares, con 8% anual sobre saldo.")}
        </p>
        <p className="mt-2.5 text-[13px]">{t("Versión de prueba. Dinero de prueba, sin valor real.")}</p>
        <a href="#simulador" className="mt-6 inline-block rounded-full bg-white px-8 py-4 font-semibold text-ink">
          {t("Calcular mi préstamo")}
        </a>
      </div>

      <div className="w-48 rounded-[10px] border border-white/45 bg-[#060c34]/45 px-4 py-6 backdrop-blur">
        <p className="text-xs">{t(d.etiqueta)}</p>
        <p className="mt-1 font-display text-3xl font-bold">{t(d.ejemplo)}</p>
        <p className="mt-2 inline-block rounded-full bg-white px-3.5 py-1 text-xs font-bold text-ink">{t("Ejemplo")}</p>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        {DESTINOS.map((x, n) => (
          <button
            key={x.nombre}
            type="button"
            onClick={() => setI(n)}
            aria-pressed={i === n}
            className={`min-h-11 rounded-full border-2 border-white px-6 text-[15px] font-bold ${i === n ? "bg-white text-ink" : "text-white"}`}
          >
            {t(x.nombre)}
          </button>
        ))}
      </div>
    </section>
  );
}
