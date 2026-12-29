"use client";
import { useT } from "@/lib/idioma/idioma";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Encabezado, EsqueletoPantalla, ListaMovimientos, Vacio } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import type { Movimiento } from "@/lib/pagos/describir";
import { juntar } from "@/lib/pagos/lista";
import { crearRecuerdo } from "@/lib/comun/recuerdo";

type Pagina = { movimientos: Movimiento[]; hayMas: boolean };

const PRIMERA = "/api/movimientos";

/** Lo cargado con "Ver más" y el scroll: al abrir un comprobante y volver, se sigue en el mismo lugar. */
const recuerdo = crearRecuerdo<{ lista: Movimiento[]; hayMas: boolean; y: number }>(10 * 60_000);

export default function Movimientos() {
  const t = useT();
  // Al volver se muestra al instante lo que se veía (todas las páginas), o al menos la primera.
  const [lista, setLista] = useState<Movimiento[] | null>(() => recuerdo.leer()?.lista ?? enCache<Pagina>(PRIMERA)?.movimientos ?? null);
  const [hayMas, setHayMas] = useState(() => recuerdo.leer()?.hayMas ?? enCache<Pagina>(PRIMERA)?.hayMas ?? false);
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
  // Al salir se anota lo visto y la altura; al entrar se vuelve a esa altura.
  const actual = useRef({ lista, hayMas });
  useEffect(() => {
    actual.current = { lista, hayMas };
  }, [lista, hayMas]);
  useEffect(() => {
    const y = recuerdo.leer()?.y;
    if (y) window.scrollTo({ top: y, behavior: "instant" });
    return () => {
      const { lista: l, hayMas: h } = actual.current;
      if (l) recuerdo.guardar({ lista: l, hayMas: h, y: window.scrollY });
    };
  }, []);

  // Al instante cuando llega o sale dinero (y un respaldo cada minuto).
  useEnVivo(pedir);

  async function cargar(antesDe?: string) {
    setCargando(true);
    await pedir(antesDe);
    setCargando(false);
  }

  return (
    <>
      <Encabezado titulo={SECCIONES.movimientos.nombre} detalle={t(SECCIONES.movimientos.detalle)} />
      {!lista && !error && <EsqueletoPantalla />}
      {lista && (
        <div className="nb-card px-4 py-1">
          {lista.length ? <ListaMovimientos lista={lista} totales /> : <Vacio titulo={t("Todavía no tienes movimientos")} texto={t("Aquí verás cada envío, cobro y cuota, con su fecha y su comprobante.")} accion={{ href: "/app/recibir", txt: "Recibir dinero" }} />}
        </div>
      )}
      {error && <div className="mt-4"><Alerta tipo="error">{t(error)}</Alerta></div>}
      {(hayMas || error) && (
        <Boton variant="secondary" className="mt-4 min-h-12 w-full" disabled={cargando} onClick={() => void cargar(lista?.at(-1)?.id)}>
          {cargando && <Spinner />} {error ? t("Intentar de nuevo") : t("Ver más")}
        </Boton>
      )}
    </>
  );
}
