import { describe, expect, it } from "vitest";
import { guardarBool, leerBool } from "@/lib/comun/preferencia";

const memoria = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
};

describe("preferencias sí/no", () => {
  it("por defecto es no y se recuerda lo que elige la persona, por clave", () => {
    const a = memoria();
    expect(leerBool(a, "pp:saldo-oculto")).toBe(false);
    guardarBool(a, "pp:saldo-oculto", true);
    expect(a.m.get("pp:saldo-oculto")).toBe("1");
    expect(leerBool(a, "pp:saldo-oculto")).toBe(true);
    expect(leerBool(a, "pp:otra")).toBe(false);
    guardarBool(a, "pp:saldo-oculto", false);
    expect(leerBool(a, "pp:saldo-oculto")).toBe(false);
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
    expect(leerBool(roto, "x")).toBe(false);
    expect(() => guardarBool(roto, "x", true)).not.toThrow();
    expect(leerBool(null, "x")).toBe(false);
  });
});
