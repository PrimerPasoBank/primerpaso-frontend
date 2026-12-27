import { describe, expect, it } from "vitest";
import { CLAVE_SALDO_OCULTO, guardarOculto, leerOculto } from "@/lib/cuenta/privacidad";

const memoria = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("saldo oculto", () => {
  it("por defecto se ve y se recuerda lo que elige la persona", () => {
    const a = memoria();
    expect(leerOculto(a)).toBe(false);
    guardarOculto(a, true);
    expect(a.m.get(CLAVE_SALDO_OCULTO)).toBe("1");
    expect(leerOculto(a)).toBe(true);
    guardarOculto(a, false);
    expect(leerOculto(a)).toBe(false);
  });

  it("si el navegador no deja guardar, no rompe", () => {
    const roto = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceeded");
      },
    };
    expect(leerOculto(roto)).toBe(false);
    expect(() => guardarOculto(roto, true)).not.toThrow();
    expect(leerOculto(null)).toBe(false);
  });
});
