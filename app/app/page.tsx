import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Inicio from "@/components/cuenta/Inicio";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Inicio · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return (
    <>
      {user.congelada && <AvisoCongelada />}
      <Inicio nombre={user.fullName?.split(" ")[0] || `@${user.handle}`} handle={user.handle} perfilId={user.id} />
    </>
  );
}
