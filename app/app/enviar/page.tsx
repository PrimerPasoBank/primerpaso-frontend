import Enviar from "@/components/cuenta/Enviar";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = { title: `Enviar · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function Pagina() {
  await clienteDePagina();
  return (
    <div className="max-w-xl">
      <Enviar />
    </div>
  );
}
