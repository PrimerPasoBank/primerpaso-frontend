"use client";
import { useT } from "@/lib/idioma/idioma";
// Piezas que comparten las pantallas de la cuenta.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { copiar } from "@/lib/comun/cliente";
import { dinero } from "@/lib/pagos/montos";
import { cuandoFue, horaDe, tituloDeDia } from "@/lib/comun/tiempo";
import { agruparPorDia } from "@/lib/pagos/lista";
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

export function BotonCopiar({ texto, children }: { texto: string; children: string }) {
  const t = useT();
  const [estado, setEstado] = useState<"" | "ok" | "no">("");
  return (
    <button
      type="button"
      onClick={async () => setEstado((await copiar(texto)) ? "ok" : "no")}
      className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream"
    >
      <span aria-live="polite">{estado === "ok" ? t("Copiado") : estado === "no" ? t("No se pudo copiar") : children}</span>
    </button>
  );
}

function FilaMovimiento({ m }: { m: Movimiento }) {
  const t = useT();
  const n = BigInt(m.stroops);
  // Dentro de un día agrupado, la fecha ya está en el título: basta la hora.
  return (
    <li>
      <details className="group">
        <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0">
            <span className="block truncate font-semibold text-ink">{t(m.titulo)}</span>
            <span className="block truncate text-sm text-ink/60">{t(m.nota) || horaDe(m.fecha)}</span>
          </span>
          <span className={`shrink-0 font-bold tabular-nums ${n > 0n ? "text-brandink" : "text-ink"}`}>
            <span className="sr-only">{n > 0n ? t("Entraron") : t("Salieron")}</span>
            <span aria-hidden="true">{n > 0n ? "+ " : "− "}</span>
            {dinero(n < 0n ? -n : n)}
          </span>
        </summary>
        <p className="pb-4 text-sm text-ink/70">
          {t(cuandoFue(m.fecha))}
          {m.link && (
            <>
              {" · "}
              <a href={m.link} target="_blank" rel="noreferrer" className="font-semibold text-brandink underline underline-offset-2">{t("Ver comprobante")}</a>
            </>
          )}
        </p>
      </details>
    </li>
  );
}

/** Movimientos agrupados por día ("Hoy", "Ayer", "Lunes 22 de diciembre"), como un extracto. */
export function ListaMovimientos({ lista }: { lista: Movimiento[] }) {
  const t = useT();
  const grupos = agruparPorDia(lista, (iso) => tituloDeDia(iso));
  return (
    <div className="space-y-2">
      {grupos.map((g) => (
        <section key={g.dia} aria-label={t(g.titulo)}>
          <h3 className="pt-3 text-xs font-semibold text-ink/50">{t(g.titulo)}</h3>
          <ul className="divide-y divide-line">
            {g.movimientos.map((m) => (
              <FilaMovimiento key={m.id} m={m} />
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
export function Vacio({ titulo, texto, accion }: { titulo: string; texto: string; accion?: { href: string; txt: string } }) {
  const t = useT();
  return (
    <div className="py-6 text-center">
      <p className="font-semibold text-ink">{t(titulo)}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">{t(texto)}</p>
      {accion && (
        <Link href={accion.href} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
          {t(accion.txt)}
        </Link>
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
