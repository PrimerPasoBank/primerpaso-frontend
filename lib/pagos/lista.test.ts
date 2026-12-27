import { describe, expect, it } from "vitest";
import type { Movimiento } from "@/lib/pagos/describir";
import { agruparPorDia, juntar } from "@/lib/pagos/lista";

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

describe("agruparPorDia", () => {
  const en = (id: string, dia: number, h: number, min: number) => ({ id, fecha: new Date(2026, 11, dia, h, min).toISOString() }) as Movimiento;
  const titular = (iso: string) => String(new Date(iso).getDate());

  it("junta los del mismo día local y respeta el orden", () => {
    const g = agruparPorDia([en("4", 27, 23, 59), en("3", 27, 0, 1), en("2", 26, 12, 0), en("1", 24, 8, 0)], titular);
    expect(g.map((x) => [x.titulo, ids(x.movimientos)])).toEqual([
      ["27", ["4", "3"]],
      ["26", ["2"]],
      ["24", ["1"]],
    ]);
  });

  it("sin movimientos no hay grupos", () => {
    expect(agruparPorDia([], titular)).toEqual([]);
  });
});
