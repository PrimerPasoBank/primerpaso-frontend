"use client";
import { useCallback, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Encabezado, EsqueletoPantalla, ListaMovimientos, Vacio } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import type { Movimiento } from "@/lib/pagos/describir";
import { juntar } from "@/lib/pagos/lista";

type Pagina = { movimientos: Movimiento[]; hayMas: boolean };

const PRIMERA = "/api/movimientos";

export default function Movimientos({ perfilId }: { perfilId: string }) {
  // La primera página vista queda a mano: al volver se muestra al instante.
  const [lista, setLista] = useState<Movimiento[] | null>(() => enCache<Pagina>(PRIMERA)?.movimientos ?? null);
  const [hayMas, setHayMas] = useState(() => enCache<Pagina>(PRIMERA)?.hayMas ?? false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const pedir = useCallback(
    (antesDe?: string) =>
      (antesDe ? api<Pagina>(`${PRIMERA}?antesDe=${antesDe}`) : consultar<Pagina>(PRIMERA)).then(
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
      <Encabezado titulo={SECCIONES.movimientos.nombre} detalle={SECCIONES.movimientos.detalle} />
      {!lista && !error && <EsqueletoPantalla />}
      {lista && (
        <div className="nb-card px-4 py-1">
          {lista.length ? <ListaMovimientos lista={lista} /> : <Vacio titulo="Todavía no tienes movimientos" texto="Aquí verás cada envío, cobro y cuota, con su fecha y su comprobante." accion={{ href: "/app/recibir", txt: "Recibir dinero" }} />}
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
