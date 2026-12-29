"use client";
// Ícono de cada tipo de movimiento. El texto alternativo va dentro (sr-only):
// quien usa lector de pantalla escucha "Cuota" antes del nombre y el monto.
import { useT } from "@/lib/idioma/idioma";
import { iconoDe, type Icono } from "@/lib/pagos/movimientos-vista";
import type { Movimiento } from "@/lib/pagos/describir";

const TRAZOS: Record<Icono, string> = {
  sale: "M7 17L17 7M17 7H9M17 7v8",
  entra: "M17 7L7 17M7 17h8M7 17V9",
  credito: "M4 10l8-5 8 5M6 10v7M10 10v7M14 10v7M18 10v7M4 19h16",
  cuota: "M5 12l4 4 10-10",
  candado: "M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z",
  prueba: "M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3",
};

const FONDO: Record<Icono, string> = {
  sale: "bg-ink/5 text-ink",
  entra: "bg-brand/10 text-brandink",
  credito: "bg-sun/20 text-ink",
  cuota: "bg-sun/20 text-ink",
  candado: "bg-ink/5 text-ink/70",
  prueba: "bg-ink/5 text-ink/60",
};

export default function IconoMovimiento({ m }: { m: Pick<Movimiento, "tipo" | "stroops"> }) {
  const t = useT();
  const { icono, alt } = iconoDe(m);
  return (
    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${FONDO[icono]}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d={TRAZOS[icono]} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">{t(alt)}: </span>
    </span>
  );
}
