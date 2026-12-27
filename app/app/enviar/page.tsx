import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Enviar from "@/components/cuenta/Enviar";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";
import { SECCIONES } from "@/lib/negocio/textos";

export const metadata = { title: `${SECCIONES.enviar.nombre} · ${MARCA}` };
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
