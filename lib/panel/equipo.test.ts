import { describe, expect, it } from "vitest";
import { dinero, nombreDeRol, porcentaje, segundosATexto, textoVariacion } from "@/lib/panel/equipo";

describe("panel del equipo", () => {
  it("nombra los roles como los entiende el equipo", () => {
    expect(nombreDeRol("personal")).toBe("Cliente");
    expect(nombreDeRol("otro")).toBe("otro");
  });

  it("escribe tiempos cortos", () => {
    expect(segundosATexto(45)).toBe("45 s");
    expect(segundosATexto(180)).toBe("3 min");
    expect(segundosATexto(7500)).toBe("2 h 5 min");
    expect(segundosATexto(7200)).toBe("2 h");
  });

  it("muestra la variación con su signo, o nada si no hay comparación", () => {
    expect(textoVariacion(12)).toBe("+12 %");
    expect(textoVariacion(-5)).toBe("−5 %");
    expect(textoVariacion(0)).toBe("0 %");
    expect(textoVariacion(null)).toBeNull();
  });

  it("montos exactos y porcentajes sin dividir por cero", () => {
    expect(dinero("12500000")).toBe("$ 1,25");
    expect(porcentaje(1, 3)).toBe(33);
    expect(porcentaje(1, 0)).toBe(0);
  });
});
