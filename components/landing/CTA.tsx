import Link from "next/link";

export default function CTA() {
  return (
    <section className="pb-14 sm:pb-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[1.75rem] bg-[#18372b] px-6 py-12 text-center sm:rounded-[2.5rem] sm:px-12 sm:py-16">
          <div className="relative">
            <h2 className="text-4xl font-bold leading-none tracking-[-0.05em] text-white sm:text-5xl">
              Da tu primer paso hoy
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg font-medium text-white/90">
              Crea tu cuenta con tu correo, protégela con tu huella y convierte
              tu ahorro en tu primer crédito. Por ahora es una prueba sin dinero real.
            </p>
            <Link
              href="/registro"
              className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#d7ef91] px-6 font-bold text-[#142e26] transition hover:bg-[#cae77c]"
            >
              Comenzar gratis
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12h14M13 6l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
