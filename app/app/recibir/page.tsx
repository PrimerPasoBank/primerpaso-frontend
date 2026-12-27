import Recibir from "@/components/cuenta/Recibir";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";
import { SECCIONES } from "@/lib/negocio/textos";

export const metadata = { title: `${SECCIONES.recibir.nombre} · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return <Recibir handle={user.handle!} direccion={user.wallet!} />;
}
