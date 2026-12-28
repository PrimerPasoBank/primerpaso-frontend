"use client";

import { T, useT } from "@/lib/idioma/idioma";
import Link from "next/link";

const ROLES = [
  { titulo: "Estudiante", lema: "Pides y pagas", texto: "Simulas, solicitas tu préstamo, pagas cuotas y construyes tu puntaje.", href: "/registro" },
  { titulo: "Garante", lema: "Respaldas", texto: "Te vinculas con un código, apartas la garantía y sigues cada liberación.", href: "/registro" },
  { titulo: "Verificador", lema: "Consulta pública", texto: "Revisas puntaje e historial en el registro público, sin datos personales.", href: "#cuenta" },
];

export default function Roles() {
  const t = useT();
  return (
    <section id="roles" className="scroll-mt-10 bg-[#0c1334] px-4 py-14 text-white sm:px-6 sm:py-24 lg:py-28">
      <div className="mx-auto max-w-[1100px]">
        <h2 className="text-center text-[clamp(2.5rem,5vw,4.25rem)] font-bold leading-[1.05] tracking-[-0.035em]"><T>Elige cómo participas</T></h2>
        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {ROLES.map((r) => (
            <Link key={r.titulo} href={r.href} className="flex min-h-[170px] sm:min-h-[260px] flex-col justify-between gap-6 rounded-3xl bg-[#050920] p-7">
              <div>
                <h3 className="text-[28px] font-bold"><T>{t(r.titulo)}</T></h3>
                <p className="mt-2 font-bold"><T>{t(r.lema)}</T></p>
                <p className="mt-3.5 leading-relaxed text-[#aab1d0]"><T>{t(r.texto)}</T></p>
              </div>
              <span aria-hidden="true" className="self-end text-2xl">→</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
