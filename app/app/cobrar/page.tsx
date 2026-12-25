import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Cobrar from "@/components/cuenta/Cobrar";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Cobrar · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return (
    <>
      {user.congelada && <AvisoCongelada />}
      <Cobrar perfilId={user.id} />
    </>
  );
}
