const pasos = [
  {
    n: 1,
    color: "bg-sun",
    titulo: "Depositas tu ahorro",
    texto:
      "Apartas dólares de tu cuenta como garantía. Tú o un familiar pueden ponerlos. Nadie los puede tocar mientras pagas a tiempo, ni siquiera nosotros.",
    icono: (
      <path
        d="M12 3v12m0 0l-4-4m4 4l4-4M4 21h16"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    n: 2,
    color: "bg-azure",
    titulo: "Recibes tu préstamo",
    texto:
      "Cuando aprobamos tu solicitud, recibes hasta el 80% de tu garantía directo en tu cuenta. No necesitas historial previo.",
    icono: (
      <path
        d="M3 8h18v10H3zM3 8l3-4h12l3 4M8 13h.01M12 13h4"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    n: 3,
    color: "bg-coral",
    titulo: "Pagas y liberas",
    texto:
      "Cada cuota que pagas libera automáticamente una parte proporcional de tu garantía y queda registrada en tu historial.",
    icono: (
      <path
        d="M9 12l2 2 4-4m-3-7a9 9 0 110 18 9 9 0 010-18z"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    n: 4,
    color: "bg-lime",
    titulo: "Recuperas tu ahorro",
    texto:
      "Al terminar de pagar, recuperas el 100% de tu garantía y recibes una credencial de buen pagador que cualquiera puede verificar.",
    icono: (
      <path
        d="M12 15a3 3 0 100-6 3 3 0 000 6zm0 0v6m-7-9a7 7 0 1114 0"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
];

export default function ComoFunciona() {
  return (
    <section id="como-funciona" className="scroll-mt-20 border-b border-[#dfe8dc] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <h2 className="text-4xl font-bold leading-none tracking-[-0.05em] text-[#142e26] sm:text-5xl">
            Cómo funciona el crédito
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-[#43594f]">
            Tu ahorro vuelve a ti a medida que pagas. Si no pagas, solo se cobra
            lo que debes y el resto también vuelve a ti.
          </p>
        </div>

        <ol className="mt-8 grid gap-4 sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map((p) => (
            <li
              key={p.n}
              className="h-full rounded-[1.5rem] border border-[#dfe8dc] bg-white p-6"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`grid h-12 w-12 place-items-center rounded-xl ${p.color} text-ink`}
                >
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                    {p.icono}
                  </svg>
                </span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">{p.titulo}</h3>
              <p className="mt-2 text-sm font-medium leading-relaxed text-ink/70">
                {p.texto}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
