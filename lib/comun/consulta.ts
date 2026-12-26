"use client";
// Caché de consultas del navegador.
//
// - Dos componentes que piden lo mismo a la vez (el Inicio y Enviar piden el
//   resumen) comparten un solo pedido.
// - Al volver a una pantalla se muestra al instante lo último que se vio y se
//   actualiza por detrás: la persona no ve "…" cada vez que navega.
// - Al cerrar sesión se borra todo: en una computadora compartida no quedan
//   datos de otra persona en memoria.
import { api } from "@/lib/comun/cliente";

type Entrada = { datos?: unknown; en: number; promesa?: Promise<unknown> };
const entradas = new Map<string, Entrada>();

type Opciones = {
  /** Cuánto tiempo sirve una respuesta guardada sin volver a pedirla. 0: siempre se pide. */
  frescoMs?: number;
  ahora?: () => number;
  pedir?: (url: string) => Promise<unknown>;
};

/** Pide `url` una sola vez aunque la llamen varios a la vez; usa lo guardado si sigue fresco. */
export function consultar<T>(url: string, { frescoMs = 0, ahora = Date.now, pedir = api }: Opciones = {}): Promise<T> {
  const e = entradas.get(url);
  if (e?.promesa) return e.promesa as Promise<T>;
  if (e && "datos" in e && ahora() - e.en < frescoMs) return Promise.resolve(e.datos as T);

  const promesa = pedir(url).then(
    (datos) => {
      entradas.set(url, { datos, en: ahora() });
      return datos as T;
    },
    (error) => {
      // Un error no borra lo último bueno: la pantalla lo sigue mostrando.
      const anterior = entradas.get(url);
      if (anterior) delete anterior.promesa;
      if (anterior && !("datos" in anterior)) entradas.delete(url);
      throw error;
    },
  );
  entradas.set(url, { ...(e ?? { en: 0 }), promesa });
  return promesa;
}

/** Lo último guardado para `url`, para pintar la pantalla antes de que llegue lo nuevo. */
export function enCache<T>(url: string): T | undefined {
  return entradas.get(url)?.datos as T | undefined;
}

/** Olvida lo guardado: todo, o solo las URLs que empiezan por `prefijo`. */
export function olvidarConsultas(prefijo?: string) {
  for (const url of [...entradas.keys()]) if (prefijo === undefined || url.startsWith(prefijo)) entradas.delete(url);
}
