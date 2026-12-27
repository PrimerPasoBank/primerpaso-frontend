"use client";
// ¿Hay internet? navigator.onLine con sus eventos. Sirve para avisar sin
// conexión y para reintentar solo al volver, en vez de mostrar errores.
import { useEffect, useRef, useSyncExternalStore } from "react";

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

/** Llama a `reintentar` cada vez que vuelve la conexión (no al montar). */
export function useAlVolverLaConexion(reintentar: () => unknown) {
  const ultima = useRef(reintentar);
  useEffect(() => {
    ultima.current = reintentar;
  });
  useEffect(() => {
    const alVolver = () => void ultima.current();
    window.addEventListener("online", alVolver);
    return () => window.removeEventListener("online", alVolver);
  }, []);
}
