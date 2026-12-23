"use client";
// Piezas que comparten las pantallas de la cuenta.
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { copiar } from "@/lib/comun/cliente";
import { stroopsATexto } from "@/lib/pagos/montos";
import type { Movimiento } from "@/lib/pagos/describir";

export function Encabezado({ titulo, volver = "/app" }: { titulo: string; volver?: string }) {
  return (
    <header className="mb-6 flex items-center gap-2">
      <Link href={volver} aria-label="Volver" className="-ml-2 grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-ink/5">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      <h1 className="text-xl font-bold text-ink">{titulo}</h1>
    </header>
  );
}

/** Enlace con aspecto de botón grande. */
export function Accion({ href, children, secundaria }: { href: string; children: ReactNode; secundaria?: boolean }) {
  return (
    <Link
      href={href}
      className={`flex min-h-12 flex-1 items-center justify-center rounded-2xl px-4 font-semibold transition ${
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
      className="min-h-11 rounded-2xl border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-cream"
    >
      <span aria-live="polite">{estado === "ok" ? "Copiado" : estado === "no" ? "No se pudo copiar" : children}</span>
    </button>
  );
}

const cuando = (iso: string) =>
  new Intl.DateTimeFormat("es-BO", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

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
                  <span className="block truncate text-sm text-ink/60">{m.nota || cuando(m.fecha)}</span>
                </span>
                <span className={`shrink-0 font-bold tabular-nums ${n > 0n ? "text-brandink" : "text-ink"}`}>
                  {n > 0n ? "+ " : "− "}
                  {stroopsATexto(n < 0n ? -n : n)}
                </span>
              </summary>
              <p className="pb-4 text-sm text-ink/70">
                {cuando(m.fecha)}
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

export function EsqueletoPantalla() {
  return (
    <div className="animate-pulse space-y-5" role="status" aria-label="Cargando">
      <div className="h-7 w-40 rounded-lg bg-ink/10" />
      <div className="h-40 rounded-3xl bg-ink/10" />
      <div className="h-56 rounded-3xl bg-ink/10" />
    </div>
  );
}
