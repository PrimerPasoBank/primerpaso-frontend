import { T } from "@/lib/idioma/idioma";
const BARRAS = ["h-[18%] bg-[#8ea0ff]", "h-[28%] bg-[#8ea0ff]", "h-[38%] bg-[#8ea0ff]", "h-1/2 bg-white", "h-[64%] bg-white", "h-4/5 bg-white", "h-full bg-accent"];

export default function Beneficios() {
  return (
    <>
      <section id="beneficios" className="mx-auto grid max-w-[1240px] scroll-mt-10 gap-5 px-4 py-14 sm:px-6 sm:py-24 lg:grid-cols-[2fr_1fr] lg:py-32">
        <div className="rounded-[2.25rem] bg-brand p-8 text-white sm:p-12">
          <h2 className="text-[clamp(2.25rem,4.4vw,3.875rem)] font-bold leading-none tracking-[-0.035em]"><T>Cada pago habla bien de ti.</T></h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed">
            <T>Tu historial queda en un registro público, sin datos personales. Cualquiera puede verificarlo con el enlace de tu cuenta.</T>
          </p>
          <div aria-hidden="true" className="mt-10 flex h-44 items-end gap-2.5">
            {BARRAS.map((b, i) => (
              <div key={i} className={`flex-1 rounded-[10px] ${b}`} />
            ))}
          </div>
        </div>
        <div className="grid gap-5">
          <div className="rounded-[2.25rem] bg-accent p-10">
            <p className="font-display text-8xl font-bold leading-none tracking-tight">80%</p>
            <p className="mt-3 text-lg font-semibold"><T>de tu ahorro, como préstamo.</T></p>
          </div>
          <div className="rounded-[2.25rem] bg-[#f4f6fe] p-10">
            <p className="font-display text-8xl font-bold leading-none tracking-tight text-brandink">&lt;24h</p>
            <p className="mt-3 text-lg font-semibold"><T>es lo que normalmente tarda la aprobación.</T></p>
          </div>
        </div>
      </section>
    </>
  );
}
