"use client";
import { useCallback, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Encabezado, EsqueletoPantalla, ListaMovimientos } from "@/components/cuenta/piezas";
import { api } from "@/lib/comun/cliente";
import { useEnVivo } from "@/lib/comun/en-vivo";
import type { Movimiento } from "@/lib/pagos/describir";
import { juntar } from "@/lib/pagos/lista";

type Pagina = { movimientos: Movimiento[]; hayMas: boolean };

export default function Movimientos({ perfilId }: { perfilId: string }) {
  const [lista, setLista] = useState<Movimiento[] | null>(null);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const pedir = useCallback(
    (antesDe?: string) =>
      api<Pagina>(`/api/movimientos${antesDe ? `?antesDe=${antesDe}` : ""}`).then(
        (p) => {
          setLista((l) => (antesDe ? [...(l ?? []), ...p.movimientos] : juntar(p.movimientos, l)));
          // Al refrescar la primera página no se pierde el "Ver más" de lo ya cargado.
          setHayMas((h) => (antesDe ? p.hayMas : p.hayMas || h));
          setError("");
        },
        (e) => setError((e as Error).message),
      ),
    [],
  );
  // Al instante cuando llega o sale dinero (y un respaldo cada minuto).
  useEnVivo(perfilId, ["account_movements"], pedir);

  async function cargar(antesDe?: string) {
    setCargando(true);
    await pedir(antesDe);
    setCargando(false);
  }

  return (
    <>
      <Encabezado titulo="Movimientos" />
      {!lista && !error && <EsqueletoPantalla />}
      {lista && (
        <div className="nb-card px-4 py-1">
          {lista.length ? <ListaMovimientos lista={lista} /> : <p className="py-4 text-sm text-ink/60">Aquí verás lo que envías y recibes.</p>}
        </div>
      )}
      {error && <div className="mt-4"><Alerta tipo="error">{error}</Alerta></div>}
      {(hayMas || error) && (
        <Boton variant="secondary" className="mt-4 min-h-12 w-full" disabled={cargando} onClick={() => void cargar(lista?.at(-1)?.id)}>
          {cargando && <Spinner />} {error ? "Intentar de nuevo" : "Ver más"}
        </Boton>
      )}
    </>
  );
}
