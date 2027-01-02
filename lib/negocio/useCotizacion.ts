"use client";
// La cotización USD→Bs para mostrar montos aproximados en bolivianos.
// Cambia pocas veces: se pide una vez cada 5 minutos. Si falla, no se muestra.
import { useEffect, useState } from "react";
import { consultar, enCache } from "@/lib/comun/consulta";
import type { Cotizacion } from "@/lib/negocio/cotizacion";

const COTIZACION = "/api/cotizacion";

export function useCotizacion(): Cotizacion | null {
  const [c, setC] = useState<Cotizacion | null>(() => enCache<{ cotizacion: Cotizacion }>(COTIZACION)?.cotizacion ?? null);
  useEffect(() => {
    consultar<{ cotizacion: Cotizacion }>(COTIZACION, { frescoMs: 5 * 60_000 }).then(
      (r) => setC(r.cotizacion),
      () => {},
    );
  }, []);
  return c;
}
