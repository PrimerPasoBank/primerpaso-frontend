import { describe, expect, it } from "vitest";
import { explicarAtraso } from "@/lib/creditos/atraso";

const q = (extra = {}) => ({ totalProximaCuota: 106, vencido: 0, recargo: 0, enMora: false, ...extra });

describe("explicarAtraso", () => {
  it("al día no hay nada que explicar", () => {
    expect(explicarAtraso(q())).toBeNull();
  });

  it("con una cuota vencida: cuánto debes, que pagar tarde no tiene recargo y lo que cuesta en puntos", () => {
    expect(explicarAtraso(q({ enMora: true, vencido: 106, recargo: 2.12 }))).toEqual({
      debes: 106,
      cuotasDeMas: false,
      recargo: 2.12,
      pasos: [
        "Paga $ 106 ahora: te pones al día.",
        "Pagar tarde no tiene recargo, pero cada cuota con atraso resta 40 puntos a tu historial.",
        "Si se cobra de tu garantía, se suma un recargo de $ 2,12.",
      ],
    });
  });

  it("con más de una cuota vencida dice que hay que pagar una por una", () => {
    const e = explicarAtraso(q({ enMora: true, vencido: 212, recargo: 4.24 }))!;
    expect(e.cuotasDeMas).toBe(true);
    expect(e.pasos[0]).toBe("Debes $ 212 en total. Paga $ 106 ahora y repite hasta ponerte al día.");
  });

  it("un centavo de diferencia por redondeo no cuenta como otra cuota", () => {
    expect(explicarAtraso(q({ enMora: true, vencido: 106.004 }))!.cuotasDeMas).toBe(false);
  });
});
