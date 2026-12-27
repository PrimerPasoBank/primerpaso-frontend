"use client";
// ¿Hay internet? navigator.onLine con sus eventos, para avisar sin conexión.
// Al volver, useEnVivo recarga cada pantalla.
import { useSyncExternalStore } from "react";

function suscribir(fn: () => void) {
  window.addEventListener("online", fn);
  window.addEventListener("offline", fn);
  return () => {
    window.removeEventListener("online", fn);
    window.removeEventListener("offline", fn);
  };
}

/** true con conexión. En el servidor se asume que hay. */
export const useEnLinea = () => useSyncExternalStore(suscribir, () => navigator.onLine, () => true);

