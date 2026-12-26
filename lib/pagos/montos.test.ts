import { describe, expect, it } from "vitest";
import { dinero, partirMonto, stroopsATexto, textoAStroops } from "@/lib/pagos/montos";

describe("montos", () => {
  it.each([["20", "200000000"], ["20,5", "205000000"], ["20.50", "205000000"], [" 0,01 ", "100000"], ["99999999.99", "999999999900000"]])(
    "%j se entiende", (texto, esperado) => expect(String(textoAStroops(texto))).toBe(esperado));

  it.each(["", "0", "0,00", "-1", "+5", "1e3", "1.000", "1,000", "1.000,50", "20,505", "abc", "0x10", ".5", "5.", "100000000"])(
    "%j se rechaza en vez de adivinar", (texto) => expect(() => textoAStroops(texto)).toThrow());

  it("muestra el monto exacto, con dos decimales como mínimo", () => {
    expect(stroopsATexto(200_000_000n)).toBe("20,00");
    expect(stroopsATexto(12_345_000_000_000n)).toBe("1.234.500,00");
    expect(stroopsATexto(1n)).toBe("0,0000001");
    expect(stroopsATexto(90_071_992_547_409_930_000n)).toBe("9.007.199.254.740,993");
  });
});

describe("partirMonto", () => {
  it("separa los centavos para mostrarlos más chicos", () => {
    expect(partirMonto("1.234,56")).toEqual(["1.234", "56"]);
    expect(partirMonto(stroopsATexto(12_500_000n))).toEqual(["1", "25"]);
  });
  it("muestra solo dos decimales y corta sin redondear", () => {
    expect(partirMonto(stroopsATexto(12_223_733_334n))).toEqual(["1.222", "37"]);
    expect(partirMonto("0,999")).toEqual(["0", "99"]);
    expect(partirMonto("5,5")).toEqual(["5", "50"]);
  });
  it("deja el texto entero si no hay coma", () => {
    expect(partirMonto("…")).toEqual(["…", ""]);
  });
});

describe("dinero", () => {
  it("muestra el monto con $ y siempre dos decimales", () => {
    expect(dinero(12_345_000_000n)).toBe("$ 1.234,50");
    expect(dinero("10000000")).toBe("$ 1,00");
    expect(dinero(0n)).toBe("$ 0,00");
  });

  it("corta en el centavo sin redondear hacia arriba", () => {
    expect(dinero(199_999n)).toBe("$ 0,01");
    expect(dinero(99_999n)).toBe("$ 0,00");
  });

  it("los negativos llevan el signo antes del $", () => {
    expect(dinero(-15_000_000n)).toBe("-$ 1,50");
  });
});
