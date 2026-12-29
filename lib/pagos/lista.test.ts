import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Movimiento } from "@/lib/pagos/describir";
import { agruparPorDia, juntar, recienLlegados } from "@/lib/pagos/lista";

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
  const en = (id: string, dia: number, h: number, min: number, stroops = "0") => ({ id, stroops, fecha: new Date(2026, 11, dia, h, min).toISOString() }) as Movimiento;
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

describe("total del día", () => {
  const en = (id: string, dia: number, stroops: string) => ({ id, stroops, fecha: new Date(2026, 11, dia, 12, 0).toISOString() }) as Movimiento;

  it("suma lo que entró y resta lo que salió, sin perder centavos", () => {
    const g = agruparPorDia([en("3", 28, "250000000"), en("2", 28, "-105000000"), en("1", 27, "-1")], () => "");
    expect(g.map((x) => x.total)).toEqual([145_000_000n, -1n]);
  });
});

describe("agruparPorDia en la hora de La Paz", () => {
  const zona = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = "America/La_Paz";
  });
  afterAll(() => {
    process.env.TZ = zona;
  });
  const utc = (id: string, iso: string) => ({ id, stroops: "1", fecha: iso }) as Movimiento;
  const titular = (iso: string) => new Date(iso).toDateString();

  it("las 23:30 de La Paz son del mismo día aunque en UTC ya sea el siguiente", () => {
    // 01-ene 03:30 UTC = 31-dic 23:30 en La Paz; 31-dic 04:10 UTC = 31-dic 00:10.
    const g = agruparPorDia([utc("3", "2027-01-01T04:05:00Z"), utc("2", "2027-01-01T03:30:00Z"), utc("1", "2026-12-31T04:10:00Z")], titular);
    expect(g.map((x) => ids(x.movimientos))).toEqual([["3"], ["2", "1"]]);
    expect(g[1].titulo).toBe("Thu Dec 31 2026");
    expect(g[1].total).toBe(2n);
  });
});

describe("recienLlegados", () => {
  it("solo los más nuevos que el primero que ya se veía", () => {
    expect(recienLlegados(["03", "02"].map(mov), ["05", "04", "03", "02"].map(mov))).toEqual(["05", "04"]);
    expect(recienLlegados(["03"].map(mov), ["03", "02"].map(mov))).toEqual([]);
  });

  it("en la primera carga, o con la lista vacía, no resalta nada", () => {
    expect(recienLlegados(null, ["01"].map(mov))).toEqual([]);
    expect(recienLlegados([], ["01"].map(mov))).toEqual([]);
  });
});
