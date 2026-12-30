import { describe, expect, it } from "vitest";
import { revisarMaximo } from "@/lib/cobros/maximo";

describe("máximo de cobros abiertos (panel admin)", () => {
  it("acepta un entero de 1 a 200, con espacios alrededor", () => {
    expect(revisarMaximo("20")).toEqual({ ok: true, maximo: 20 });
    expect(revisarMaximo(" 1 ")).toEqual({ ok: true, maximo: 1 });
    expect(revisarMaximo("200")).toEqual({ ok: true, maximo: 200 });
  });

  it("rechaza lo que el backend rechazaría, con el mismo mensaje", () => {
    for (const malo of ["0", "201", "2,5", "2.5", "-3", "veinte"]) {
      expect(revisarMaximo(malo)).toEqual({ ok: false, error: "El máximo va de 1 a 200 cobros abiertos" });
    }
  });

  it("vacío no es error todavía: solo no deja guardar", () => {
    expect(revisarMaximo("")).toEqual({ ok: false, error: "" });
  });
});
