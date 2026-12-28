"use client";
import { useEffect, useRef } from "react";

const INTERVALO_MS = 60_000;

/** Consulta la API al montar, cada minuto visible, al volver a la pestaña y al recuperar internet. */
export function useEnVivo(recargar: () => unknown) {
  const ultima = useRef(recargar);
  useEffect(() => {
    ultima.current = recargar;
  });

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    let cancelado = false;
    let cargando = false;
    const ciclo = async () => {
      if (cargando || cancelado) return;
      clearTimeout(t);
      cargando = true;
      try {
        if (document.visibilityState === "visible") await ultima.current();
      } finally {
        cargando = false;
        if (!cancelado) t = setTimeout(ciclo, INTERVALO_MS);
      }
    };
    const alVolver = () => {
      if (document.visibilityState === "visible") void ciclo();
    };
    const alReconectar = () => void ciclo();
    void ciclo();
    document.addEventListener("visibilitychange", alVolver);
    window.addEventListener("online", alReconectar);
    return () => {
      cancelado = true;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("online", alReconectar);
    };
  }, []);
}
