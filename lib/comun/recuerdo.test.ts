import { describe, expect, it } from "vitest";
import { crearRecuerdo } from "@/lib/comun/recuerdo";

describe("crearRecuerdo", () => {
  it("devuelve lo guardado mientras está fresco", () => {
    const r = crearRecuerdo<{ y: number }>(10 * 60_000);
    expect(r.leer(0)).toBeNull();
    r.guardar({ y: 840 }, 1_000);
    expect(r.leer(1_000 + 5 * 60_000)).toEqual({ y: 840 });
  });

  it("se olvida pasado el tiempo máximo, o a pedido", () => {
    const r = crearRecuerdo<number>(1_000);
    r.guardar(3, 0);
    expect(r.leer(1_001)).toBeNull();
    // Y no revive: ya se borró.
    expect(r.leer(500)).toBeNull();
    r.guardar(4, 0);
    r.olvidar();
    expect(r.leer(1)).toBeNull();
  });

  it("cada recuerdo es independiente", () => {
    const a = crearRecuerdo<string>(1_000);
    const b = crearRecuerdo<string>(1_000);
    a.guardar("a", 0);
    expect(b.leer(0)).toBeNull();
  });
});
