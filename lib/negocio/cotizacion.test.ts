import { describe, expect, it } from "vitest";
import { aCentavosBs, aproximadoBs, leerTasa, tasaTexto, textoBs, usdABs } from "@/lib/negocio/cotizacion";

const USD = 10_000_000n;

describe("aCentavosBs", () => {
  it("convierte con la cotización exacta, sin float", () => {
    expect(aCentavosBs(1000n * USD, "6.9600")).toBe(696_000n);
    expect(aCentavosBs(1n * USD, "9.85")).toBe(985n);
    expect(aCentavosBs(123_456_789n, "6.96")).toBe(8_593n); // 12,3456789 × 6,96 = 85,9259 → 85,93
  });

  it("redondea al centavo más cercano, la mitad hacia arriba", () => {
    // 0,0005 USD × 10 = 0,005 Bs → 0,01
    expect(aCentavosBs(5_000n, "10")).toBe(1n);
    // 0,0004 USD × 10 = 0,004 Bs → 0,00
    expect(aCentavosBs(4_000n, "10")).toBe(0n);
  });

  it("rechaza una cotización mal escrita", () => {
    expect(() => aCentavosBs(USD, "6,96")).toThrow();
    expect(() => aCentavosBs(USD, "6.96001")).toThrow();
  });
});

describe("textoBs y aproximadoBs", () => {
  it("formatea como en Bolivia", () => {
    expect(textoBs(123_450n)).toBe("Bs 1.234,50");
    expect(textoBs(5n)).toBe("Bs 0,05");
    expect(aproximadoBs(1000n * USD, { bobPorUsd: "6.9600" })).toBe("≈ Bs 6.960,00");
  });
});

describe("tasaTexto", () => {
  it("quita los ceros sobrantes y usa coma", () => {
    expect(tasaTexto("6.9600")).toBe("6,96");
    expect(tasaTexto("10.0000")).toBe("10");
    expect(tasaTexto("9.8550")).toBe("9,855");
  });
});

describe("leerTasa", () => {
  it("acepta coma o punto y devuelve la tasa con punto", () => {
    expect(leerTasa("6,96")).toEqual({ ok: true, tasa: "6.96" });
    expect(leerTasa(" 6.9612 ")).toEqual({ ok: true, tasa: "6.9612" });
    expect(leerTasa("7")).toEqual({ ok: true, tasa: "7" });
  });

  it("rechaza lo que el backend también rechazaría", () => {
    expect(leerTasa("6,96123").ok).toBe(false);
    expect(leerTasa("0,5").ok).toBe(false);
    expect(leerTasa("101").ok).toBe(false);
    expect(leerTasa("seis").ok).toBe(false);
    expect(leerTasa("").ok).toBe(false);
    expect(leerTasa("6,9,6").ok).toBe(false);
  });
});

describe("usdABs", () => {
  it("un monto en dólares con centavos, aproximado en bolivianos", () => {
    expect(usdABs(108.33, { bobPorUsd: "6.96" })).toBe("≈ Bs 753,98");
    expect(usdABs(0.1 + 0.2, { bobPorUsd: "6.96" })).toBe("≈ Bs 2,09");
    expect(usdABs(1000, { bobPorUsd: "6.9650" })).toBe("≈ Bs 6.965,00");
  });
});
