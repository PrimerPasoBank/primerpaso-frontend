"use client";

import { T, useT } from "@/lib/idioma/idioma";
const PASOS = [
  { n: "01", titulo: "Apartas", texto: "Tú o un familiar garante apartan dólares como respaldo.", clase: "bg-[#f4f6fe]", numero: "text-brandink" },
  { n: "02", titulo: "Recibes", texto: "Al aprobarse tu solicitud, hasta el 80% de tu garantía llega a tu cuenta.", clase: "bg-brand text-white", numero: "" },
  { n: "03", titulo: "Recuperas", texto: "Cada cuota libera una parte. Al terminar, el 100% de tu garantía es tuyo otra vez.", clase: "bg-ink text-white", numero: "text-accent" },
];

export default function ComoFunciona() {
  const t = useT();
  return (
    <section id="como-funciona" className="mx-auto max-w-[1240px] scroll-mt-10 px-4 py-14 sm:px-6 sm:py-24 lg:py-32">
      <h2 className="text-[clamp(2.75rem,6vw,5.5rem)] font-bold uppercase leading-[0.95] tracking-[-0.04em]">
        <T>Tu ahorro</T>
        <br />
        <T>no se va. Vuelve.</T>
      </h2>
      <ol className="mt-14 grid gap-5 lg:grid-cols-3">
        {PASOS.map((p) => (
          <li key={p.n} className={`flex min-h-[220px] sm:min-h-[340px] flex-col justify-between gap-6 rounded-[2rem] p-8 ${p.clase}`}>
            <span className={`font-display text-8xl font-bold leading-none ${p.numero}`}>{p.n}</span>
            <div>
              <h3 className="text-[28px] font-bold"><T>{t(p.titulo)}</T></h3>
              <p className="mt-2.5 leading-relaxed"><T>{t(p.texto)}</T></p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
