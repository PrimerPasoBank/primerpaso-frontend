// Glosario de la app: un único nombre para cada concepto y cada sección. La
// navegación, los títulos y los avisos usan estos nombres; si uno cambia,
// cambia aquí. La guía completa está en docs/voz-y-tono.md del backend.

export type Seccion = { href: string; nombre: string; detalle: string };

/** Secciones de la cuenta, en el orden de la navegación. */
export const SECCIONES = {
  inicio: { href: "/app", nombre: "Inicio", detalle: "Este es el estado de tu cuenta." },
  enviar: { href: "/app/enviar", nombre: "Enviar", detalle: "Envía dinero a cualquier usuario de PrimerPaso, al instante y sin costo." },
  recibir: {
    href: "/app/recibir",
    nombre: "Recibir",
    detalle: "Comparte tu usuario con quien tenga PrimerPaso. Si te envían desde otra app, comparte tu dirección.",
  },
  cobrar: {
    href: "/app/cobrar",
    nombre: "Cobrar",
    detalle: "Crea un cobro y comparte el enlace o el QR. Te pagan con su cuenta de PrimerPaso, sin costo.",
  },
  familia: { href: "/app/familia", nombre: "Familia", detalle: "Hasta 5 personas que se apoyan: se piden dinero y lo envían al instante, sin costo." },
  movimientos: { href: "/app/movimientos", nombre: "Movimientos", detalle: "Todo lo que entró y salió de tu cuenta." },
  credito: {
    href: "/app/credito",
    nombre: "Crédito",
    detalle: "Préstamos para tus estudios con tu saldo como garantía, y los créditos que respaldas.",
  },
  perfil: { href: "/app/perfil", nombre: "Perfil", detalle: "Tus datos y el estado de tu cuenta." },
  ayuda: { href: "/app/ayuda", nombre: "Ayuda", detalle: "Respuestas rápidas y cómo hablar con nosotros." },
} as const satisfies Record<string, Seccion>;

/**
 * Cómo se llama cada cosa ante el cliente. La clave es el término interno; el
 * valor, la palabra que ve la persona.
 */
export const PALABRAS = {
  wallet: "cuenta",
  usdc: "dólares",
  transaccion: "operación",
  firmar: "confirmar con tu passkey",
  colateral: "garantía",
  depositarColateral: "apartar la garantía",
  prestamo: "crédito",
  cuota: "cuota",
  cobro: "cobro",
  pedido: "pedido de dinero",
  garante: "garante",
  kyc: "verificar tu identidad",
  handle: "usuario",
  email: "correo",
} as const;
