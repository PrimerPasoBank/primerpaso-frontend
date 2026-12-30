"use client";
import { useT } from "@/lib/idioma/idioma";
// Piezas que comparten las pantallas de la cuenta.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { copiar } from "@/lib/comun/cliente";
import { dinero } from "@/lib/pagos/montos";
import { horaDe, tituloDeDia } from "@/lib/comun/tiempo";
import IconoMovimiento from "@/components/cuenta/movimientos/IconoMovimiento";
import { agruparPorDia } from "@/lib/pagos/lista";
import { filaConTecla } from "@/lib/pagos/movimientos-vista";
import { iniciales } from "@/lib/pagos/enviar";
import type { Movimiento } from "@/lib/pagos/describir";

/** Título de una sección de la cuenta. La navegación está en la barra lateral. */
export function Encabezado({ titulo, detalle }: { titulo: string; detalle?: string }) {
  const t = useT();
  return (
    <header className="mb-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{t(titulo)}</h1>
      {detalle && <p className="mt-1 max-w-prose text-ink/60">{t(detalle)}</p>}
    </header>
  );
}

/** Enlace con aspecto de botón grande. */
export function Accion({ href, children, secundaria }: { href: string; children: ReactNode; secundaria?: boolean }) {
  return (
    <Link
      href={href}
      className={`flex min-h-12 flex-1 items-center justify-center rounded-full px-4 font-semibold transition ${
        secundaria ? "border border-line bg-white text-ink hover:bg-cream" : "bg-brandink text-white hover:opacity-90"
      }`}
    >
      {children}
    </Link>
  );
}

/** Cuánto se ve la confirmación de "copiado" antes de volver a ofrecer copiar. */
const CONFIRMACION_MS = 2_500;

/**
 * Copia un texto y lo confirma a la vista (un ✓ y `listo`, que dice qué se
 * copió); a los 2,5 s vuelve a ofrecer copiar.
 */
export function BotonCopiar({ texto, children, listo = "Copiado" }: { texto: string; children: string; listo?: string }) {
  const t = useT();
  const [estado, setEstado] = useState<"" | "ok" | "no">("");
  useEffect(() => {
    if (!estado) return;
    const reloj = setTimeout(() => setEstado(""), CONFIRMACION_MS);
    return () => clearTimeout(reloj);
  }, [estado]);
  return (
    <button
      type="button"
      onClick={async () => setEstado((await copiar(texto)) ? "ok" : "no")}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${
        estado === "ok" ? "border-lime bg-lime/15 text-ink" : "border-line bg-white text-ink hover:bg-cream"
      }`}
    >
      {estado === "ok" && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      <span aria-live="polite">{estado === "ok" ? t(listo) : estado === "no" ? t("No se pudo copiar") : t(children)}</span>
    </button>
  );
}

/** Monto con signo y color: lo que entra resalta; lo que sale, en tinta. */
export function MontoMovimiento({ stroops, className = "" }: { stroops: bigint; className?: string }) {
  const t = useT();
  const entra = stroops > 0n;
  return (
    <span className={`shrink-0 font-bold tabular-nums ${entra ? "text-brandink" : "text-ink"} ${className}`}>
      <span className="sr-only">{entra ? t("Entraron") : t("Salieron")}</span>
      <span aria-hidden="true">{entra ? "+ " : "− "}</span>
      {dinero(stroops < 0n ? -stroops : stroops)}
    </span>
  );
}

const FILA = "flex min-h-16 w-full items-center gap-3 rounded-xl px-2 py-3 text-left transition-colors hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand";

/**
 * Una fila abre el detalle: en Movimientos, en el panel lateral (onAbrir); en
 * otras pantallas, lleva a Movimientos con ?ver=. El comprobante en la red
 * está solo en el detalle, con su explicación.
 */
function FilaMovimiento({ m, onAbrir, resaltado }: { m: Movimiento; onAbrir?: (m: Movimiento) => void; resaltado?: boolean }) {
  const t = useT();
  // Dentro de un día agrupado, la fecha ya está en el título: basta la hora.
  const contenido = (
    <>
      <IconoMovimiento m={m} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-ink">{t(m.titulo)}</span>
        <span className="block truncate text-sm text-ink/60">{t(m.nota) || horaDe(m.fecha)}</span>
      </span>
      <MontoMovimiento stroops={BigInt(m.stroops)} />
    </>
  );
  return (
    <li className={resaltado ? "nb-recien rounded-xl" : undefined}>
      {onAbrir ? (
        <button type="button" data-movimiento={m.id} onClick={() => onAbrir(m)} className={FILA}>
          {contenido}
        </button>
      ) : (
        <Link href={`/app/movimientos?ver=${encodeURIComponent(m.id)}`} data-movimiento={m.id} className={FILA}>
          {contenido}
        </Link>
      )}
    </li>
  );
}

type PropsLista = {
  lista: Movimiento[];
  /** Abre el detalle en la misma pantalla. Sin él, cada fila es un enlace. */
  onAbrir?: (m: Movimiento) => void;
  /** Ids recién llegados: se resaltan unos segundos. */
  resaltados?: ReadonlySet<string>;
  /** Muestra el total de cada día junto a su título. */
  totales?: boolean;
};

/** Movimientos agrupados por día ("Hoy", "Ayer", "Lunes 22 de diciembre"), como un extracto. */
export function ListaMovimientos({ lista, onAbrir, resaltados, totales }: PropsLista) {
  const t = useT();
  const grupos = agruparPorDia(lista, (iso) => tituloDeDia(iso));
  // Flechas, Inicio y Fin recorren las filas; Enter abre la que tiene el foco.
  function alTeclear(e: React.KeyboardEvent<HTMLDivElement>) {
    const filas = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-movimiento]")];
    const actual = filas.indexOf(e.target as HTMLElement);
    if (actual < 0) return;
    const siguiente = filaConTecla(actual, filas.length, e.key);
    if (siguiente === null) return;
    e.preventDefault();
    filas[siguiente].focus();
  }
  return (
    <div className="space-y-2" onKeyDown={alTeclear}>
      {grupos.map((g) => (
        <section key={g.dia} aria-label={t(g.titulo)}>
          <h3 className="flex items-baseline justify-between gap-3 pt-3 text-xs font-semibold text-ink/50">
            <span>{t(g.titulo)}</span>
            {totales && g.total !== 0n && (
              <span className="tabular-nums">
                <span className="sr-only">{t("Total del día")}: </span>
                {g.total > 0n ? "+ " : "− "}
                {dinero(g.total < 0n ? -g.total : g.total)}
              </span>
            )}
          </h3>
          <ul>
            {g.movimientos.map((m) => (
              <FilaMovimiento key={m.id} m={m} onAbrir={onAbrir} resaltado={resaltados?.has(m.id)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Lista vacía: dice qué va a aparecer aquí y ofrece el primer paso, en vez
 * de dejar la pantalla en blanco.
 */
/** Pantalla vacía que invita a actuar: un enlace (href) o un botón (onClick). */
export function Vacio({
  titulo,
  texto,
  accion,
}: {
  titulo: string;
  texto: string;
  accion?: { href: string; txt: string } | { onClick: () => void; txt: string };
}) {
  const t = useT();
  return (
    <div className="py-6 text-center">
      <p className="font-semibold text-ink">{t(titulo)}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">{t(texto)}</p>
      {accion && "href" in accion && (
        <Link href={accion.href} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
          {t(accion.txt)}
        </Link>
      )}
      {accion && "onClick" in accion && (
        <button type="button" onClick={accion.onClick} className="mt-3 inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream">
          {t(accion.txt)}
        </button>
      )}
    </div>
  );
}

export function EsqueletoPantalla() {
  const t = useT();
  return (
    <div className="animate-pulse space-y-8" role="status" aria-label={t("Cargando tu cuenta")}>
      {/* Misma forma que el Inicio: saludo, tarjeta del saldo con sus 4 accesos, movimientos y la columna de la derecha. */}
      <div className="space-y-2">
        <div className="h-9 w-56 rounded-lg bg-ink/10" />
        <div className="h-5 w-40 rounded-lg bg-ink/10" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <div className="rounded-3xl bg-ink/15 p-6 sm:p-8">
            <div className="h-4 w-28 rounded bg-ink/10" />
            <div className="mt-3 h-12 w-48 rounded-xl bg-ink/10 sm:h-14" />
            <div className="mt-8 grid grid-cols-4 gap-2 sm:max-w-md sm:gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-ink/10" />
              ))}
            </div>
          </div>
          <div className="space-y-3 rounded-3xl bg-ink/5 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-ink/10" />
            ))}
          </div>
        </div>
        <div className="h-48 rounded-3xl bg-ink/10" />
      </div>
    </div>
  );
}

/** Migas de pan: dónde estás y cómo volver ("Inicio › Ayuda"). La última es la página actual. */
export function Migas({ camino }: { camino: { href?: string; txt: string }[] }) {
  const t = useT();
  return (
    <nav aria-label={t("Estás en")} className="mb-3 text-sm text-ink/60">
      <ol className="flex flex-wrap items-center gap-1">
        {camino.map((p, i) => (
          <li key={p.txt} className="flex items-center gap-1">
            {i > 0 && <span aria-hidden="true">›</span>}
            {p.href ? (
              <Link href={p.href} className="rounded font-semibold text-brandink hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">
                {t(p.txt)}
              </Link>
            ) : (
              <span aria-current="page">{t(p.txt)}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Círculo con las iniciales de la persona: se reconoce de un vistazo, como en el celular. */
export function Avatar({ nombre, grande }: { nombre: string; grande?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full bg-brand/15 font-display font-bold text-brandink ${grande ? "h-20 w-20 text-2xl" : "h-12 w-12 text-base"}`}
    >
      {iniciales(nombre)}
    </span>
  );
}
