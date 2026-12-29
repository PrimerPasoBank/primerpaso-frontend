"use client";
// Avisa cuando un elemento está por entrar en pantalla (400 px antes), para
// cargar la página siguiente sin que la persona tenga que tocar nada.
import { useEffect, useRef, type RefObject } from "react";

export function useAlVerse(ref: RefObject<Element | null>, activo: boolean, alVerse: () => void) {
  const ultimo = useRef(alVerse);
  useEffect(() => {
    ultimo.current = alVerse;
  });
  useEffect(() => {
    const el = ref.current;
    if (!activo || !el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver((entradas) => entradas.some((e) => e.isIntersecting) && ultimo.current(), { rootMargin: "400px 0px" });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, activo]);
}
