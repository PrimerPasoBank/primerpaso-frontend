import { describe, expect, it } from "vitest";
import type { Movimiento } from "@/lib/pagos/describir";
import { juntar } from "@/lib/pagos/lista";

const mov = (id: string) => ({ id }) as Movimiento;
const ids = (l: Movimiento[]) => l.map((m) => m.id);

describe("juntar", () => {
  it("un movimiento nuevo queda arriba sin perder las páginas ya cargadas", () => {
    const previa = ["05", "04", "03", "02", "01"].map(mov);
    expect(ids(juntar(["06", "05", "04"].map(mov), previa))).toEqual(["06", "05", "04", "03", "02", "01"]);
  });

  it("la primera carga es la página tal cual", () => {
    expect(ids(juntar(["02", "01"].map(mov), null))).toEqual(["02", "01"]);
  });

  it("sin movimientos queda vacía", () => {
    expect(juntar([], [mov("01")])).toEqual([]);
  });
});
