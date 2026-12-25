import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Enviar from "@/components/cuenta/Enviar";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Enviar · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  const user = await clienteDePagina();
  return (
    <div className="max-w-xl">
      {user.congelada && <AvisoCongelada />}
      <Enviar />
    </div>
  );
}
