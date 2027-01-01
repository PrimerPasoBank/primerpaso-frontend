"use client";
// Idioma de la interfaz. El texto en español es la clave: si falta la
// traducción, se ve en español. La elección queda en este navegador.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { EN } from "@/lib/idioma/en";

export type Idioma = "es" | "en";
type Datos = Record<string, unknown>;

const CLAVE = "idioma";
const oyentes = new Set<() => void>();
let elegido: Idioma | null = null;

function leer(): Idioma {
  if (elegido) return elegido;
  try {
    return localStorage.getItem(CLAVE) === "en" ? "en" : "es";
  } catch {
    return "es";
  }
}

function suscribir(avisar: () => void) {
  oyentes.add(avisar);
  return () => {
    oyentes.delete(avisar);
  };
}

export function cambiarIdioma(idioma: Idioma) {
  elegido = idioma;
  try {
    localStorage.setItem(CLAVE, idioma);
  } catch {}
  oyentes.forEach((avisar) => avisar());
}

// Frases que llegan ya armadas (p. ej. "Cuota 2 de 10"): se comparan con las
// claves que tienen huecos, de la más específica a la más general.
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const PATRONES = Object.keys(EN)
  .map((clave) => ({ clave, partes: clave.split(/\{\w+\}/) }))
  .filter(({ partes }) => partes.length > 1 && partes.join("").replace(/\s/g, "").length >= 3)
  .sort((a, b) => b.partes.join("").length - a.partes.join("").length)
  .map(({ clave, partes }) => ({
    clave,
    huecos: clave.match(/\{\w+\}/g) ?? [],
    patron: new RegExp(`^${partes.map(escapar).join("(.*?)")}$`),
  }));

function porPatron(texto: string): string | undefined {
  for (const { clave, huecos, patron } of PATRONES) {
    const hallado = patron.exec(texto);
    if (!hallado) continue;
    // Un hueco también puede ser un texto armado ("2 días 3 h"): es más corto, así que esto termina.
    return huecos.reduce((s, hueco, i) => s.replace(hueco, () => EN[hallado[i + 1]] ?? porPatron(hallado[i + 1]) ?? hallado[i + 1]), EN[clave]);
  }
}

export function traducir<V>(idioma: Idioma, texto: V, datos?: Datos): V {
  if (typeof texto !== "string") return texto;
  const base = idioma === "en" ? (EN[texto] ?? porPatron(texto) ?? texto) : texto;
  return (datos ? base.replace(/\{(\w+)\}/g, (todo, k) => String(datos[k] ?? todo)) : base) as V;
}

export function useIdioma(): Idioma {
  return useSyncExternalStore<Idioma>(suscribir, leer, () => "es");
}

export function useT() {
  const idioma = useIdioma();
  return useCallback(<V,>(texto: V, datos?: Datos) => traducir(idioma, texto, datos), [idioma]);
}

/** Para componentes de servidor: <T>Texto en español</T>. */
export function T({ children }: { children: string }) {
  return <>{useT()(children)}</>;
}

/** El botón ES | EN. En la portada va en la barra; en las demás pantallas, flotando abajo. */
export function SelectorIdioma({ flotante = false, encimaDeBarra = false }: { flotante?: boolean; encimaDeBarra?: boolean }) {
  const idioma = useIdioma();
  useEffect(() => {
    document.documentElement.lang = idioma;
  }, [idioma]);
  return (
    <div role="group" aria-label={idioma === "en" ? "Language" : "Idioma"} className={`flex rounded-full border border-line bg-white p-0.5 text-xs font-bold ${flotante ? "fixed bottom-4 left-4 z-50 shadow-lg" : ""} ${encimaDeBarra ? "max-lg:z-10 max-lg:bottom-[calc(5rem+env(safe-area-inset-bottom))] lg:left-auto lg:right-3" : ""}`}>
      {(["es", "en"] as const).map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => cambiarIdioma(i)}
          aria-pressed={idioma === i}
          className={`min-h-9 rounded-full px-2.5 uppercase max-[360px]:px-1.5 ${idioma === i ? "bg-[#111a45] text-white" : "text-[#111a45]"}`}
        >
          {i}
        </button>
      ))}
    </div>
  );
}

/** Para el layout: la portada ya lo muestra en su barra. */
export function SelectorFlotante() {
  const ruta = usePathname();
  if (ruta === "/") return null;
  // En la cuenta, en celular, va por encima de la barra inferior.
  return <SelectorIdioma flotante encimaDeBarra={ruta.startsWith("/app")} />;
}
