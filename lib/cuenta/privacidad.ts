"use client";
// Ocultar el saldo (el ojo del Inicio), como en las apps de banco: útil en
// público o al compartir pantalla. Se recuerda en este navegador.
import { useCallback, useSyncExternalStore } from "react";

export const CLAVE_SALDO_OCULTO = "pp:saldo-oculto";

type Almacen = Pick<Storage, "getItem" | "setItem">;

export function leerOculto(almacen: Almacen | null): boolean {
  try {
    return almacen?.getItem(CLAVE_SALDO_OCULTO) === "1";
  } catch {
    return false;
  }
}

export function guardarOculto(almacen: Almacen | null, oculto: boolean): void {
  try {
    almacen?.setItem(CLAVE_SALDO_OCULTO, oculto ? "1" : "0");
  } catch {
    // Modo privado o almacenamiento lleno: el ojo funciona igual en esta visita.
  }
}

const avisar = new Set<() => void>();
const almacen = () => (typeof window === "undefined" ? null : window.localStorage);

function suscribir(fn: () => void) {
  avisar.add(fn);
  // Otra pestaña lo cambió.
  const enOtra = (e: StorageEvent) => e.key === CLAVE_SALDO_OCULTO && fn();
  window.addEventListener("storage", enOtra);
  return () => {
    avisar.delete(fn);
    window.removeEventListener("storage", enOtra);
  };
}

/** [oculto, alternar]. En el servidor siempre visible, para no desajustar la hidratación. */
export function useSaldoOculto(): [boolean, () => void] {
  const oculto = useSyncExternalStore(suscribir, () => leerOculto(almacen()), () => false);
  const alternar = useCallback(() => {
    guardarOculto(almacen(), !leerOculto(almacen()));
    for (const fn of avisar) fn();
  }, []);
  return [oculto, alternar];
}
