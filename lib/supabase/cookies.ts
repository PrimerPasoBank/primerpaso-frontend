// Dominio de la cookie de sesión. Tiene que ser el mismo que COOKIE_DOMAIN en
// el backend (ej. ".tudominio" con la web en app.tudominio y la API en
// api.tudominio). Vacío en local: localhost comparte la cookie entre puertos.
export const opcionesDeCookie = () =>
  process.env.NEXT_PUBLIC_COOKIE_DOMAIN ? { domain: process.env.NEXT_PUBLIC_COOKIE_DOMAIN } : undefined;
