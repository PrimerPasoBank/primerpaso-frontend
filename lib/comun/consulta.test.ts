import { beforeEach, describe, expect, it, vi } from "vitest";
import { consultar, enCache, olvidarConsultas } from "@/lib/comun/consulta";

let reloj = 1_000;
const ahora = () => reloj;

beforeEach(() => {
  olvidarConsultas();
  reloj = 1_000;
});

describe("consultar", () => {
  it("dos pedidos iguales a la vez hacen una sola llamada", async () => {
    const pedir = vi.fn(async () => ({ saldo: "10" }));
    const [a, b] = await Promise.all([consultar("/r", { pedir, ahora }), consultar("/r", { pedir, ahora })]);
    expect(a).toEqual({ saldo: "10" });
    expect(b).toBe(a);
    expect(pedir).toHaveBeenCalledTimes(1);
  });

  it("usa lo guardado mientras esté fresco y vuelve a pedir cuando vence", async () => {
    const pedir = vi.fn(async () => ({ n: pedir.mock.calls.length }));
    await consultar("/r", { pedir, ahora });
    reloj += 4_000;
    expect(await consultar("/r", { pedir, ahora, frescoMs: 5_000 })).toEqual({ n: 1 });
    reloj += 2_000;
    expect(await consultar("/r", { pedir, ahora, frescoMs: 5_000 })).toEqual({ n: 2 });
  });

  it("sin frescoMs siempre pide de nuevo, pero deja lo anterior a la vista", async () => {
    const pedir = vi.fn(async () => ({ n: pedir.mock.calls.length }));
    await consultar("/r", { pedir, ahora });
    const nueva = consultar("/r", { pedir, ahora });
    expect(enCache("/r")).toEqual({ n: 1 });
    expect(await nueva).toEqual({ n: 2 });
    expect(enCache("/r")).toEqual({ n: 2 });
  });

  it("un error no borra lo último bueno y se puede reintentar", async () => {
    await consultar("/r", { pedir: async () => ({ ok: 1 }), ahora });
    await expect(consultar("/r", { pedir: async () => Promise.reject(new Error("sin red")), ahora })).rejects.toThrow("sin red");
    expect(enCache("/r")).toEqual({ ok: 1 });
    expect(await consultar("/r", { pedir: async () => ({ ok: 2 }), ahora })).toEqual({ ok: 2 });
  });

  it("un primer pedido que falla no deja nada guardado", async () => {
    await expect(consultar("/x", { pedir: async () => Promise.reject(new Error("no")), ahora })).rejects.toThrow();
    expect(enCache("/x")).toBeUndefined();
  });

  it("al cerrar sesión se olvida todo, o solo un prefijo", async () => {
    await consultar("/api/cuenta/resumen", { pedir: async () => 1, ahora });
    await consultar("/api/familia", { pedir: async () => 2, ahora });
    olvidarConsultas("/api/familia");
    expect(enCache("/api/familia")).toBeUndefined();
    expect(enCache("/api/cuenta/resumen")).toBe(1);
    olvidarConsultas();
    expect(enCache("/api/cuenta/resumen")).toBeUndefined();
  });
});
