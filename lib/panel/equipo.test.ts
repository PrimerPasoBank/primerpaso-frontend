import { describe, expect, it } from "vitest";
import { dinero, estadoPlanFamilia, nombreDeRol, porcentaje, segundosATexto, textoVariacion } from "@/lib/panel/equipo";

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

describe("plan Familia en el panel", () => {
  const base = { mes: "2026-12", familias: 20, activas: 7, uso: 35, umbral: 30, minimoDeFamilias: 10, listo: true, precioCentavos: 299 };
  it("listo para cobrar cuando el uso pasa el umbral con familias suficientes", () => {
    expect(estadoPlanFamilia(base)).toEqual({ tono: "lime", texto: "Ya se puede cobrar: el 35% de las familias lo usó este mes (se cobra desde el 30%)." });
  });

  it("todavía no, con el uso frente al umbral", () => {
    expect(estadoPlanFamilia({ ...base, activas: 4, uso: 20, listo: false })).toEqual({
      tono: "neutro",
      texto: "Todavía gratis: el 20% de las familias lo usó este mes y se cobra desde el 30%.",
    });
  });

  it("con pocas familias dice cuántas faltan para medir", () => {
    expect(estadoPlanFamilia({ ...base, familias: 6, activas: 6, uso: 100, listo: false }).texto).toBe(
      "Todavía gratis: faltan 4 familias para medir el uso (hacen falta 10).",
    );
  });
});
