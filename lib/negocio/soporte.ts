// Cómo contactar al equipo. Se configura por entorno para no dejar en el
// código un correo o número que todavía no existe.
//   NEXT_PUBLIC_SOPORTE_CORREO   ej. ayuda@tudominio.bo
//   NEXT_PUBLIC_SOPORTE_WHATSAPP ej. 59170000000 (solo números, con código de país)

export type Contacto = { tipo: "correo" | "whatsapp"; texto: string; href: string };

export function contactosDe(env: { correo?: string; whatsapp?: string }): Contacto[] {
  const c: Contacto[] = [];
  const correo = env.correo?.trim();
  if (correo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) c.push({ tipo: "correo", texto: correo, href: `mailto:${correo}` });
  const wa = env.whatsapp?.replace(/\D/g, "");
  if (wa && wa.length >= 8) c.push({ tipo: "whatsapp", texto: `WhatsApp +${wa}`, href: `https://wa.me/${wa}` });
  return c;
}

/** Contactos configurados; vacío si no hay ninguno. */
export const CONTACTOS = contactosDe({
  correo: process.env.NEXT_PUBLIC_SOPORTE_CORREO,
  whatsapp: process.env.NEXT_PUBLIC_SOPORTE_WHATSAPP,
});
