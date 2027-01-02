import { describe, expect, it } from "vitest";
import { simular } from "@/lib/creditos/calculos";
import { pasosDeLaGarantia } from "@/lib/creditos/garantia";

describe("pasosDeLaGarantia", () => {
  it("explica en tres pasos cuánto se aparta, cuánto vuelve con cada cuota y qué pasa al terminar", () => {
    expect(pasosDeLaGarantia(simular(1000, 10))).toEqual([
      "Apartas $ 1.250 de tu saldo. Sigue siendo tuyo: queda guardado mientras pagas.",
      "Cada cuota que pagas te devuelve $ 125.",
      "Con la última cuota recuperas todo. Solo si no pagas se cobra de ahí lo que debes.",
    ]);
  });

  it("con una sola cuota no habla de devoluciones por partes", () => {
    expect(pasosDeLaGarantia(simular(500, 1))).toEqual([
      "Apartas $ 625 de tu saldo. Sigue siendo tuyo: queda guardado mientras pagas.",
      "Al pagar la cuota recuperas todo. Solo si no pagas se cobra de ahí lo que debes.",
    ]);
  });
});
