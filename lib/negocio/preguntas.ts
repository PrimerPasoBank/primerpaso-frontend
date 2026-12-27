// Preguntas frecuentes: las muestran la landing y la Ayuda dentro de la app.
export type Pregunta = { q: string; a: string };

export const PREGUNTAS: Pregunta[] = [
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
