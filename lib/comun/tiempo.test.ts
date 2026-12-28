import { describe, expect, it } from "vitest";
import { cuandoFue, fechaCompleta, saludo, tituloDeDia } from "@/lib/comun/tiempo";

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

describe("saludo", () => {
  it("cambia con la hora local", () => {
    expect(saludo(new Date(2026, 11, 27, 5, 0))).toBe("Buenos días");
    expect(saludo(new Date(2026, 11, 27, 11, 59))).toBe("Buenos días");
    expect(saludo(new Date(2026, 11, 27, 12, 0))).toBe("Buenas tardes");
    expect(saludo(new Date(2026, 11, 27, 19, 0))).toBe("Buenas noches");
    expect(saludo(new Date(2026, 11, 27, 2, 0))).toBe("Buenas noches");
  });
});

describe("tituloDeDia", () => {
  it("hoy, ayer y el día de la semana con mayúscula", () => {
    expect(tituloDeDia(local(2026, 11, 26, 9, 0), ahora)).toBe("Hoy");
    expect(tituloDeDia(local(2026, 11, 25, 9, 0), ahora)).toBe("Ayer");
    expect(tituloDeDia(local(2026, 11, 23, 9, 0), ahora)).toBe("Miércoles 23 de diciembre");
    expect(tituloDeDia(local(2025, 11, 23, 9, 0), ahora)).toMatch(/^Martes 23 de diciembre de 2025$/);
  });
});

describe("fechaCompleta", () => {
  it("día, mes corto, año y hora de 24 h, sin punto en el mes", () => {
    const t = fechaCompleta(new Date(2026, 11, 28, 8, 5).toISOString());
    expect(t).toMatch(/^28 dic 2026, 08:05$/);
  });
});
