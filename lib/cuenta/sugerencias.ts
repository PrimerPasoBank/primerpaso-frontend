"use client";
// Sugerencias de @usuario mientras se escribe (Enviar, invitar a la familia).
import { useEffect, useState } from "react";
import { api } from "@/lib/comun/cliente";

export type Contacto = { handle: string; nombre: string };

/** Sugerencias del backend con una pausa de 250 ms: no se pide una por tecla. */
export function useSugerencias(texto: string) {
  const [lista, setLista] = useState<{ para: string; personas: Contacto[] }>({ para: "", personas: [] });
  useEffect(() => {
    if (texto.length < 2) return;
    let vigente = true;
    const t = setTimeout(() => {
      api<{ sugerencias: Contacto[] }>(`/api/usuarios/buscar?prefijo=${encodeURIComponent(texto)}`).then(
        (r) => vigente && setLista({ para: texto, personas: r.sugerencias }),
        () => vigente && setLista({ para: texto, personas: [] }),
      );
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [texto]);
  // Solo se muestran las de lo que está escrito ahora, nunca las de antes.
  return texto.length >= 2 && lista.para === texto ? lista.personas : [];
}
