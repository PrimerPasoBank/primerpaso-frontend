import { T } from "@/lib/idioma/idioma";
import Image from "next/image";

export default function FamiliaGarante() {
  return (
    <section className="relative isolate flex min-h-[440px] sm:min-h-[640px] items-end bg-ink">
      <Image src="/landing/aula.jpg" alt="Estudiantes conversando y riendo en un aula universitaria" fill sizes="100vw" className="-z-10 object-cover" />
      <div className="m-5 max-w-xl rounded-[2rem] bg-brand p-8 text-white sm:m-8 sm:p-10">
        <h2 className="text-[clamp(2.125rem,4.4vw,3.75rem)] font-bold leading-none tracking-[-0.035em]"><T>¿Tu familia te respalda?</T></h2>
        <p className="mt-4 text-lg leading-relaxed"><T>Un garante puede apartar la garantía por ti, ver tu avance y ayudarte a pagar.</T></p>
      </div>
    </section>
  );
}
