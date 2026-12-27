"use client";
// Piezas que comparten las pantallas de la cuenta.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { copiar } from "@/lib/comun/cliente";
import { dinero } from "@/lib/pagos/montos";
import { cuandoFue } from "@/lib/comun/tiempo";
import type { Movimiento } from "@/lib/pagos/describir";

/** Título de una sección de la cuenta. La navegación está en la barra lateral. */
export function Encabezado({ titulo, detalle }: { titulo: string; detalle?: string }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">{titulo}</h1>
      {detalle && <p className="mt-1 max-w-prose text-ink/60">{detalle}</p>}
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
  const [estado, setEstado] = useState<"" | "ok" | "no">("");
  return (
    <button
      type="button"
      onClick={async () => setEstado((await copiar(texto)) ? "ok" : "no")}
      className="min-h-11 rounded-full border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream"
    >
      <span aria-live="polite">{estado === "ok" ? "Copiado" : estado === "no" ? "No se pudo copiar" : children}</span>
    </button>
  );
}

export function ListaMovimientos({ lista }: { lista: Movimiento[] }) {
  return (
    <ul className="divide-y divide-line">
      {lista.map((m) => {
        const n = BigInt(m.stroops);
        return (
          <li key={m.id}>
            <details className="group">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{m.titulo}</span>
                  <span className="block truncate text-sm text-ink/60">{m.nota || cuandoFue(m.fecha)}</span>
                </span>
                <span className={`shrink-0 font-bold tabular-nums ${n > 0n ? "text-brandink" : "text-ink"}`}>
                  <span className="sr-only">{n > 0n ? "Entraron " : "Salieron "}</span>
                  <span aria-hidden="true">{n > 0n ? "+ " : "− "}</span>
                  {dinero(n < 0n ? -n : n)}
                </span>
              </summary>
              <p className="pb-4 text-sm text-ink/70">
                {cuandoFue(m.fecha)}
                {m.link && (
                  <>
                    {" · "}
                    <a href={m.link} target="_blank" rel="noreferrer" className="font-semibold text-brandink underline underline-offset-2">
                      Ver comprobante
                    </a>
                  </>
                )}
              </p>
            </details>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Lista vacía: dice qué va a aparecer aquí y ofrece el primer paso, en vez
 * de dejar la pantalla en blanco.
 */
export function Vacio({ titulo, texto, accion }: { titulo: string; texto: string; accion?: { href: string; txt: string } }) {
  return (
    <div className="py-6 text-center">
      <p className="font-semibold text-ink">{titulo}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink/60">{texto}</p>
      {accion && (
        <Link href={accion.href} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
          {accion.txt}
        </Link>
      )}
    </div>
  );
}

export function EsqueletoPantalla() {
  return (
    <div className="animate-pulse space-y-6" role="status" aria-label="Cargando tu cuenta">
      <div className="h-9 w-56 rounded-lg bg-ink/10" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="h-48 rounded-3xl bg-ink/10" />
        <div className="h-48 rounded-3xl bg-ink/10" />
      </div>
      <div className="h-64 rounded-3xl bg-ink/10" />
    </div>
  );
}
