import Movimientos from "@/components/cuenta/Movimientos";
import { clienteDePagina } from "@/lib/cuenta/pagina";
import { MARCA } from "@/lib/negocio/marca";
import { SECCIONES } from "@/lib/negocio/textos";

export const metadata = { title: `${SECCIONES.movimientos.nombre} · ${MARCA}` };
// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

// ?ver=<id> abre el detalle de ese movimiento (llega desde la lista de Inicio).
export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await clienteDePagina();
  const { ver } = await searchParams;
  return <Movimientos ver={typeof ver === "string" ? ver.slice(0, 40) : undefined} />;
}
