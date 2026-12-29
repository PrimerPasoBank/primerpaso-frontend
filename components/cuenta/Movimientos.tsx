"use client";
import { useT } from "@/lib/idioma/idioma";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { Encabezado, EsqueletoPantalla, ListaMovimientos, Vacio } from "@/components/cuenta/piezas";
import Filtros from "@/components/cuenta/movimientos/Filtros";
import ResumenMes from "@/components/cuenta/movimientos/ResumenMes";
import DetalleMovimiento from "@/components/cuenta/movimientos/DetalleMovimiento";
import { SECCIONES } from "@/lib/negocio/textos";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { useEnVivo } from "@/lib/comun/en-vivo";
import type { Movimiento } from "@/lib/pagos/describir";
import { juntar, recienLlegados } from "@/lib/pagos/lista";
import { filtrando, urlDeLista, vacioDe, VISTA_INICIAL, type Vista } from "@/lib/pagos/movimientos-vista";
import { crearRecuerdo } from "@/lib/comun/recuerdo";
import { useAlVerse } from "@/lib/comun/al-verse";

type Pagina = { movimientos: Movimiento[]; hayMas: boolean };

const PRIMERA = "/api/movimientos";
/** Pausa antes de buscar: no se pide una vez por tecla. */
const PAUSA_BUSQUEDA_MS = 300;
/** Cuánto dura resaltado un movimiento que acaba de llegar. */
const RESALTADO_MS = 4000;

/** Lo cargado con "Ver más" y el scroll: al abrir un comprobante y volver, se sigue en el mismo lugar. */
const recuerdo = crearRecuerdo<{ lista: Movimiento[]; hayMas: boolean; y: number }>(10 * 60_000);

/** La vista con la búsqueda ya asentada: lo que se escribe se manda tras una pausa; un filtro, al instante. */
function useVistaAsentada(vista: Vista): Vista {
  const [asentada, setAsentada] = useState(vista);
  useEffect(() => {
    if (vista === asentada) return;
    const t = setTimeout(() => setAsentada(vista), vista.q === asentada.q ? 0 : PAUSA_BUSQUEDA_MS);
    return () => clearTimeout(t);
  }, [vista, asentada]);
  return asentada;
}

/** El id de un movimiento como lo da la red: lo que llega en ?ver= se revisa. */
const ID_VALIDO = /^\d{19}-\d{10}$/;

export default function Movimientos({ ver }: { ver?: string }) {
  const t = useT();
  // El detalle abierto: desde una fila (con lo que ya se ve) o desde ?ver=.
  const [abierto, setAbierto] = useState<{ id: string; base?: Movimiento } | null>(() => (ver && ID_VALIDO.test(ver) ? { id: ver } : null));
  const [vista, setVista] = useState<Vista>(VISTA_INICIAL);
  const pedida = useVistaAsentada(vista);
  const conFiltros = filtrando(pedida);
  // Al volver se muestra al instante lo que se veía (todas las páginas), o al menos la primera.
  const [lista, setLista] = useState<Movimiento[] | null>(() => recuerdo.leer()?.lista ?? enCache<Pagina>(PRIMERA)?.movimientos ?? null);
  const [hayMas, setHayMas] = useState(() => recuerdo.leer()?.hayMas ?? enCache<Pagina>(PRIMERA)?.hayMas ?? false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  // Lo que llega en vivo (Realtime o el respaldo de cada minuto) se resalta unos segundos.
  const [resaltados, setResaltados] = useState<ReadonlySet<string>>(new Set());
  const visto = useRef(lista);
  useEffect(() => {
    visto.current = lista;
  }, [lista]);
  const marcar = useCallback((ids: string[]) => {
    if (!ids.length) return;
    setResaltados(new Set(ids));
    setTimeout(() => setResaltados(new Set()), RESALTADO_MS);
  }, []);

  // La vista vigente: una respuesta de una búsqueda anterior no pisa la actual.
  const vigente = useRef(pedida);
  const pedir = useCallback((antesDe?: string) => {
    const v = vigente.current;
    const completa = !filtrando(v);
    return (antesDe || !completa ? api<Pagina>(urlDeLista(v, antesDe)) : consultar<Pagina>(PRIMERA)).then(
      (p) => {
        if (vigente.current !== v) return;
        if (!antesDe && completa) marcar(recienLlegados(visto.current, p.movimientos));
        setLista((l) => (antesDe ? [...(l ?? []), ...p.movimientos] : completa ? juntar(p.movimientos, l) : p.movimientos));
        // Al refrescar la primera página no se pierde el "Ver más" de lo ya cargado.
        setHayMas((h) => (antesDe || !completa ? p.hayMas : p.hayMas || h));
        setError("");
        return p.movimientos.length;
      },
      (e) => {
        if (vigente.current === v) setError((e as Error).message);
        return undefined;
      },
    );
  }, [marcar]);

  // Al cambiar el filtro o la búsqueda, la lista empieza de nuevo.
  const [vistaDeLaLista, setVistaDeLaLista] = useState(pedida);
  if (vistaDeLaLista !== pedida) {
    setVistaDeLaLista(pedida);
    setLista(null);
    setHayMas(false);
    setError("");
  }
  useEffect(() => {
    if (vigente.current === pedida) return;
    vigente.current = pedida;
    void pedir();
  }, [pedida, pedir]);

  // Al salir se anota lo visto y la altura; al entrar se vuelve a esa altura.
  // Solo la lista completa: una búsqueda no se recuerda.
  const actual = useRef({ lista, hayMas, conFiltros });
  useEffect(() => {
    actual.current = { lista, hayMas, conFiltros };
  }, [lista, hayMas, conFiltros]);
  useEffect(() => {
    const y = recuerdo.leer()?.y;
    if (y) window.scrollTo({ top: y, behavior: "instant" });
    return () => {
      const { lista: l, hayMas: h, conFiltros: f } = actual.current;
      if (l && !f) recuerdo.guardar({ lista: l, hayMas: h, y: window.scrollY });
    };
  }, []);

  // Al instante cuando llega o sale dinero (y un respaldo cada minuto).
  useEnVivo(pedir);

  // "Ver más" sigue ahí para teclado y lector de pantalla; además se carga solo
  // al acercarse al final, y se anuncia cuántos llegaron.
  const [anuncio, setAnuncio] = useState("");
  const final = useRef<HTMLDivElement>(null);
  const cargandoRef = useRef(false);
  async function cargar(antesDe?: string) {
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    setCargando(true);
    const n = await pedir(antesDe);
    cargandoRef.current = false;
    setCargando(false);
    if (antesDe && n !== undefined) setAnuncio(n ? t("Se cargaron {0} movimientos más", { 0: n }) : t("No hay más movimientos"));
  }
  useAlVerse(final, hayMas && !error && Boolean(lista?.length), () => void cargar(lista?.at(-1)?.id));

  // La URL dice qué detalle está abierto: recargar o compartir el enlace lo vuelve a abrir.
  function abrirDetalle(m: Movimiento) {
    setAbierto({ id: m.id, base: m });
    window.history.replaceState(null, "", `/app/movimientos?ver=${encodeURIComponent(m.id)}`);
  }
  function cerrarDetalle() {
    setAbierto(null);
    window.history.replaceState(null, "", "/app/movimientos");
  }

  const vacio = vacioDe(pedida);
  return (
    <>
      <Encabezado titulo={SECCIONES.movimientos.nombre} detalle={t(SECCIONES.movimientos.detalle)} />
      <ResumenMes />
      <Filtros vista={vista} onCambiar={setVista} />
      {!lista && !error && <EsqueletoPantalla />}
      {lista && (
        <div className="nb-card px-2 py-1 sm:px-3" aria-busy={vista !== pedida}>
          {lista.length ? (
            <ListaMovimientos lista={lista} totales onAbrir={abrirDetalle} resaltados={resaltados} />
          ) : (
            <Vacio titulo={t(vacio.titulo, vacio.datos)} texto={vacio.texto} accion={conFiltros ? undefined : { href: "/app/recibir", txt: "Recibir dinero" }} />
          )}
        </div>
      )}
      {error && (
        <div className="mt-4">
          <Alerta tipo="error">{t(error)}</Alerta>
        </div>
      )}
      <div ref={final} />
      <p className="sr-only" aria-live="polite">
        {anuncio}
      </p>
      {(hayMas || error) && (
        <Boton variant="secondary" className="mt-4 min-h-12 w-full" disabled={cargando} onClick={() => void cargar(lista?.at(-1)?.id)}>
          {cargando && <Spinner />} {error ? t("Intentar de nuevo") : t("Ver más")}
        </Boton>
      )}
      {abierto && <DetalleMovimiento key={abierto.id} id={abierto.id} base={abierto.base ?? lista?.find((m) => m.id === abierto.id)} onCerrar={cerrarDetalle} />}
    </>
  );
}
