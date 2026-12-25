import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Familia from "@/components/familia/Familia";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Familia · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return (
    <>
      {user.congelada && <AvisoCongelada />}
      <Familia perfilId={user.id} />
    </>
  );
}
