"use client";
// Preferencias de sí/no que se recuerdan en este navegador (localStorage):
// el saldo oculto, el recorrido de bienvenida ya visto… Se sincronizan entre
// pestañas y nunca rompen si el navegador no deja guardar.
import { useCallback, useSyncExternalStore } from "react";

type Almacen = Pick<Storage, "getItem" | "setItem">;

export function leerBool(almacen: Almacen | null, clave: string): boolean {
  try {
    return almacen?.getItem(clave) === "1";
  } catch {
    return false;
  }
}

export function guardarBool(almacen: Almacen | null, clave: string, valor: boolean): void {
  try {
    almacen?.setItem(clave, valor ? "1" : "0");
  } catch {
    // Modo privado o almacenamiento lleno: funciona igual en esta visita.
  }
}

const avisar = new Set<() => void>();
const almacen = () => (typeof window === "undefined" ? null : window.localStorage);

function suscribirA(clave: string) {
  return (fn: () => void) => {
    avisar.add(fn);
    const enOtra = (e: StorageEvent) => e.key === clave && fn();
    window.addEventListener("storage", enOtra);
    return () => {
      avisar.delete(fn);
      window.removeEventListener("storage", enOtra);
    };
  };
}

/**
 * [valor, cambiar]. En el servidor devuelve `enServidor`, para no desajustar
 * la hidratación; en el navegador, lo guardado.
 */
export function usePreferencia(clave: string, enServidor = false): [boolean, (v: boolean) => void] {
  const suscribir = useCallback((fn: () => void) => suscribirA(clave)(fn), [clave]);
  const valor = useSyncExternalStore(suscribir, () => leerBool(almacen(), clave), () => enServidor);
  const cambiar = useCallback(
    (v: boolean) => {
      guardarBool(almacen(), clave, v);
      for (const fn of avisar) fn();
    },
    [clave],
  );
  return [valor, cambiar];
}
