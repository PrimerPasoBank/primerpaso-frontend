"use client";

import { useRouter } from "next/navigation";
import SimuladorPrestamo from "@/components/comun/SimuladorPrestamo";

export default function Simulador() {
  const router = useRouter();
  return (
    <section id="simulador" className="scroll-mt-20 bg-[#e4eddf] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="text-4xl font-bold leading-none tracking-[-0.05em] text-[#142e26] sm:text-6xl">Calcula tu primer crédito</h2>
          <p className="mt-4 text-lg leading-relaxed text-[#43594f]">
            Elige cuánto necesitas y en cuántas cuotas: te mostramos la garantía, lo que recibes, el costo real y cómo
            recuperas tu ahorro.
          </p>
        </div>
        <div className="mt-8 sm:mt-12">
          <SimuladorPrestamo onUsar={() => router.push("/registro")} textoUsar="Crear mi cuenta" />
        </div>
      </div>
    </section>
  );
}
