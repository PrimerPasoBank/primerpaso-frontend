// Lee un cobro desde el servidor de la web para armar la vista previa de su
// enlace. Se guarda 1 minuto por código: muchas apps piden la misma vista
// previa a la vez y el backend limita por IP la consulta pública.
import "server-only";
import { cacheLife } from "next/cache";
import { urlApi } from "@/lib/comun/url-api";
import type { Cobro } from "@/lib/cobros/cobro";

export async function cobroParaVistaPrevia(codigo: string): Promise<Cobro | null> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 300 });
  if (!/^[A-Za-z0-9]{10}$/.test(codigo)) return null;
  try {
    const res = await fetch(urlApi(`/api/cobros/${codigo}`), { signal: AbortSignal.timeout(3_000) });
    if (!res.ok) return null;
    return ((await res.json()) as { cobro?: Cobro }).cobro ?? null;
  } catch {
    // Sin la vista previa el enlace igual funciona: se usa la general.
    return null;
  }
}
