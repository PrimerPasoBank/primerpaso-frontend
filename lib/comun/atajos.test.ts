import { describe, expect, it } from "vitest";
import { ATAJOS, ESPERA_MS, esCampo, siguiente } from "@/lib/comun/atajos";

describe("atajos g + letra", () => {
  it("g y luego e lleva a Enviar", () => {
    const a = siguiente({ g: null }, "g", 0);
    expect(a).toEqual({ destino: null, g: 0 });
    expect(siguiente(a, "E", 500).destino).toBe("/app/enviar");
  });

  it("si pasa demasiado tiempo o la letra no existe, no navega", () => {
    expect(siguiente({ g: 0 }, "e", ESPERA_MS + 1).destino).toBeNull();
    expect(siguiente({ g: 0 }, "z", 10)).toEqual({ destino: null, g: null });
    expect(siguiente({ g: null }, "e", 10).destino).toBeNull();
  });

  it("cada tecla es única y cada destino está en /app", () => {
    expect(new Set(ATAJOS.map((a) => a.tecla)).size).toBe(ATAJOS.length);
    for (const a of ATAJOS) expect(a.href).toMatch(/^\/app/);
  });

  it("no cuenta lo que se escribe en un campo", () => {
    expect(esCampo({ tagName: "INPUT" } as unknown as EventTarget)).toBe(true);
    expect(esCampo({ tagName: "DIV", isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(esCampo({ tagName: "BUTTON" } as unknown as EventTarget)).toBe(false);
    expect(esCampo(null)).toBe(false);
  });
});
