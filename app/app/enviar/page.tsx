import AvisoCongelada from "@/components/cuenta/AvisoCongelada";
import Enviar from "@/components/cuenta/Enviar";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";
import { SECCIONES } from "@/lib/negocio/textos";

export const metadata = { title: `${SECCIONES.enviar.nombre} · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 30) : undefined);

// ?a=usuario&monto=10 llega desde un QR de Recibir o desde "Enviar de nuevo".
export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await clienteDePagina();
  const q = await searchParams;
  return (
    <div className="max-w-xl">
      {user.congelada && <AvisoCongelada />}
      <Enviar inicial={{ handle: uno(q.a), monto: uno(q.monto) }} />
    </div>
  );
}
