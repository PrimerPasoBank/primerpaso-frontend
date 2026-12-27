import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl gap-8 px-5 pb-12 pt-8 sm:px-8 sm:pb-16 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-12 lg:pb-20 lg:pt-10">
      <div className="min-w-0 py-4 sm:py-10">
        <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#454c6b]">
          <span aria-hidden="true" className="size-2 rounded-full bg-[#ff6458]" />
          Versión de prueba · Sin dinero real
        </p>
        <h1 className="text-[clamp(2.85rem,7vw,6.25rem)] font-bold leading-[0.98] tracking-[-0.075em] text-[#0a1030]">
          Tu dinero.
          <br />
          Tu primer <span className="text-[#2449f0]">crédito.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-[#454c6b] sm:text-xl">
          Envía y cobra en dólares. Cuando llegue el momento, usa tu ahorro como respaldo para pedir tu primer crédito.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/registro"
            className="inline-flex min-h-12 items-center gap-3 rounded-full bg-[#ff6458] px-6 font-bold text-[#0a1030] transition hover:bg-[#ff7d73]"
          >
            Abrir mi cuenta <span aria-hidden="true">↗</span>
          </Link>
          <a
            href="#simulador"
            className="inline-flex min-h-12 items-center rounded-full border border-[#c3cae8] px-6 font-bold text-[#0a1030] transition hover:bg-[#e8ebfb]"
          >
            Probar el simulador
          </a>
        </div>
      </div>

      <div className="relative isolate aspect-[5/4] overflow-hidden rounded-[1.75rem] bg-[#1a35b8] sm:rounded-[2.75rem] lg:aspect-[7/8]">
        <Image
          src="/primerpaso-la-paz.webp"
          alt="Una joven usa su celular al aire libre en La Paz, Bolivia"
          fill
          preload
          sizes="(min-width: 1280px) 584px, (min-width: 1024px) 48vw, 95vw"
          className="object-cover object-[50%_42%]"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070c26]/85 to-transparent px-5 pb-5 pt-14 sm:px-8 sm:pb-8">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#ff6458]" />
            Hecho en Bolivia
          </p>
        </div>
      </div>
    </section>
  );
}
