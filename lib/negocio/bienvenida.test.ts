import { describe, expect, it } from "vitest";
import { PASOS_BIENVENIDA, pasoSiguiente } from "@/lib/negocio/bienvenida";

describe("recorrido de bienvenida", () => {
  it("tiene tres pasos, cada uno con título y texto", () => {
    expect(PASOS_BIENVENIDA).toHaveLength(3);
    for (const p of PASOS_BIENVENIDA) {
      expect(p.titulo.length).toBeGreaterThan(5);
      expect(p.texto.length).toBeGreaterThan(20);
      // Un enlace siempre lleva su texto, y al revés.
      expect(Boolean(p.href)).toBe(Boolean(p.enlace));
    }
  });

  it("avanza de a uno y termina después del último", () => {
    expect(pasoSiguiente(0)).toBe(1);
    expect(pasoSiguiente(1)).toBe(2);
    expect(pasoSiguiente(2)).toBeNull();
    expect(pasoSiguiente(0, 1)).toBeNull();
  });
});
