import Movimientos from "@/components/cuenta/Movimientos";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Movimientos · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return <Movimientos perfilId={user.id} />;
}
