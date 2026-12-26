const preguntas = [
  {
    q: "¿Es seguro?",
    a: "Cada envío y cada pago lo apruebas tú con tu huella, tu rostro o el PIN de tu celular. Sin eso, nadie puede mover tu dinero, ni siquiera nosotros. Y cada movimiento tiene su comprobante.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Abrir tu cuenta, enviar, recibir y cobrar no cuesta nada. Si pides un crédito, pagas una comisión de apertura del 1% y un interés del 8% al año sobre lo que debes. Antes de pedirlo ves el total.",
  },
  {
    q: "¿Qué pasa si pierdo mi celular?",
    a: "Tu dinero no está en el celular, así que no se pierde con él. Tu passkey se guarda en tu cuenta de Google o de Apple y vuelve contigo en un celular nuevo. Por eso, al crearla, guárdala ahí.",
  },
  {
    q: "¿Qué es la garantía y por qué la bloqueo?",
    a: "Es un ahorro en dólares que apartas mientras dura el crédito. Sirve como respaldo: nadie lo toca mientras pagas a tiempo y lo recuperas completo al terminar. Sigue siendo tuyo: si no pagas, solo se cobra lo que debes.",
  },
  {
    q: "¿Cuánto puedo pedir prestado?",
    a: "Desde $ 100 hasta $ 3.000, y hasta el 80% de tu garantía. Por ejemplo: apartas $ 1.250 y pides $ 1.000. Recibes $ 990, porque la comisión de apertura es del 1%, y pagas 8% al año sobre lo que debes, en hasta 12 cuotas.",
  },
  {
    q: "¿Qué pasa cuando pago una cuota?",
    a: "Con cada cuota vuelve a tu cuenta una parte de tu garantía. Además, la cuota queda en tu historial como pago a tiempo y sube tu puntaje.",
  },
  {
    q: "¿Y si no llego a pagar?",
    a: "De tu garantía se cobra solo lo que debes, y el resto vuelve a ti. Nunca pierdes más de lo que debes, y tu familiar garante tampoco.",
  },
  {
    q: "¿Necesito historial crediticio previo?",
    a: "No. PrimerPaso está pensado justamente para tu primer crédito: tu ahorro es el aval. A medida que pagas, construyes el historial que antes no tenías.",
  },
  {
    q: "¿Esto usa dinero real?",
    a: "Todavía no. Por ahora PrimerPaso funciona con dinero de prueba, sin valor real, para que lo pruebes sin riesgo. Te avisaremos cuando abra con dinero real.",
  },
];

export default function FAQ() {
  return (
    <section id="faq" className="border-t border-line bg-cream py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <p className="inline-block rounded-full bg-grape/15 px-3 py-1 text-sm font-bold uppercase tracking-wide text-grape">
            Preguntas frecuentes
          </p>
          <h2 className="mt-4 text-3xl font-bold text-ink sm:text-4xl">
            Lo que debes saber
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {preguntas.map((p) => (
            <details
              key={p.q}
              className="group rounded-xl bg-white p-5 nb-shadow-sm [&_svg]:open:rotate-45"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink">
                {p.q}
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="shrink-0 rounded-md bg-sun/20 p-0.5 text-sun transition-transform"
                >
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </summary>
              <p className="mt-3 text-sm font-medium leading-relaxed text-ink/70">
                {p.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
