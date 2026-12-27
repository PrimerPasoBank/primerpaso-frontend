// Recuerdo en memoria de una pantalla larga (lo cargado y dónde iba el scroll)
// para que, al abrir un detalle y volver, la persona siga donde estaba.
// Vive mientras dure la pestaña sin recargar; pasado `maxMs` se olvida, para
// no mostrar algo viejo como si fuera de ahora.

export type Recuerdo<T> = {
  guardar(valor: T, ahora?: number): void;
  leer(ahora?: number): T | null;
  olvidar(): void;
};

export function crearRecuerdo<T>(maxMs: number): Recuerdo<T> {
  let guardado: { valor: T; en: number } | null = null;
  return {
    guardar(valor, ahora = Date.now()) {
      guardado = { valor, en: ahora };
    },
    leer(ahora = Date.now()) {
      if (!guardado) return null;
      if (ahora - guardado.en > maxMs) {
        guardado = null;
        return null;
      }
      return guardado.valor;
    },
    olvidar() {
      guardado = null;
    },
  };
}
