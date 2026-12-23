import Recibir from "@/components/cuenta/Recibir";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Recibir · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return <Recibir handle={user.handle!} direccion={user.wallet!} />;
}
