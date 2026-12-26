import { describe, expect, it } from "vitest";
import { cuandoFue } from "@/lib/comun/tiempo";

const ahora = new Date(2026, 11, 26, 18, 0);
const local = (...p: [number, number, number, number, number]) => new Date(...p).toISOString();

describe("cuandoFue", () => {
  it("hoy y ayer se dicen con palabras", () => {
    expect(cuandoFue(local(2026, 11, 26, 9, 5), ahora)).toMatch(/^Hoy, 0?9:05/);
    expect(cuandoFue(local(2026, 11, 25, 23, 59), ahora)).toMatch(/^Ayer, 23:59/);
  });

  it("este año muestra día, mes y hora; otro año, la fecha con el año", () => {
    expect(cuandoFue(local(2026, 11, 12, 18, 0), ahora)).toMatch(/^12 dic, 18:00/);
    expect(cuandoFue(local(2025, 11, 12, 18, 0), ahora)).toMatch(/^12 dic( de)? 2025$/);
  });
});
