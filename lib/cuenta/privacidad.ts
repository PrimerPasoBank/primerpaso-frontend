"use client";
// Ocultar el saldo (el ojo del Inicio), como en las apps de banco: útil en
// público o al compartir pantalla. Se recuerda en este navegador.
import { useCallback } from "react";
import { usePreferencia } from "@/lib/comun/preferencia";

export const CLAVE_SALDO_OCULTO = "pp:saldo-oculto";

/** [oculto, alternar]. En el servidor siempre visible. */
export function useSaldoOculto(): [boolean, () => void] {
  const [oculto, cambiar] = usePreferencia(CLAVE_SALDO_OCULTO);
  const alternar = useCallback(() => cambiar(!oculto), [cambiar, oculto]);
  return [oculto, alternar];
}
