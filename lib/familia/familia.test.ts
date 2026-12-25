import { describe, expect, it } from "vitest";
import {
  aQuienPedir,
  detalleDeMiembro,
  etiquetaDePedido,
  iniciales,
  lugaresLibres,
  montoDePedido,
  porPagar,
  type Familia,
  type MiembroFamilia,
  type Pedido,
} from "@/lib/familia/familia";

const AHORA = new Date("2026-12-01T12:00:00Z");
const miembro = (handle: string, extra: Partial<MiembroFamilia> = {}): MiembroFamilia => ({
  id: handle,
  nombre: handle,
  handle,
  rol: "miembro",
  estado: "activo",
  desde: "2026-11-01",
  yo: false,
  ...extra,
});
const familia: Familia = {
  id: "f1",
  nombre: "Rojas",
  creada: "2026-11-01",
  soyDueno: true,
  maximo: 5,
  miembros: [miembro("ana", { rol: "dueno", yo: true }), miembro("carlos"), miembro("luis", { estado: "invitado" })],
};
const pedido = (extra: Partial<Pedido> = {}): Pedido => ({
  codigo: "Abcdefghij",
  concepto: "Pasaje",
  stroops: "500000000",
  estado: "abierto",
  vence: "2026-12-03T12:00:00Z",
  creado: "2026-12-01T12:00:00Z",
  de: { nombre: "Carlos", handle: "carlos" },
  para: { nombre: "Ana", handle: "ana" },
  ...extra,
});

describe("familia", () => {
  it("las invitaciones ocupan lugar", () => {
    expect(lugaresLibres(familia)).toBe(2);
    expect(lugaresLibres({ maximo: 5, miembros: Array(6).fill(miembro("x")) })).toBe(0);
  });

  it("describe a cada miembro en una línea", () => {
    expect(detalleDeMiembro(familia.miembros[0])).toBe("@ana · Administra la familia");
    expect(detalleDeMiembro(familia.miembros[2])).toBe("@luis · Invitación enviada");
  });

  it("iniciales del nombre o del usuario", () => {
    expect(iniciales("Ana Rojas Paz")).toBe("AR");
    expect(iniciales("@maria_quispe")).toBe("MQ");
    expect(iniciales("")).toBe("?");
  });

  it("solo se pide a miembros activos que no soy yo", () => {
    expect(aQuienPedir(familia).map((m) => m.handle)).toEqual(["carlos"]);
    expect(aQuienPedir(null)).toEqual([]);
  });
});

describe("pedidos", () => {
  it("muestra el monto y el estado", () => {
    expect(montoDePedido(pedido())).toBe("$ 50,00");
    expect(etiquetaDePedido(pedido(), AHORA)).toEqual({ txt: "Esperando · vence en 2 días", tono: "brand" });
    expect(etiquetaDePedido(pedido({ estado: "rechazado" }), AHORA).tono).toBe("coral");
    expect(etiquetaDePedido(pedido({ vence: "2026-11-30T00:00:00Z" }), AHORA).txt).toBe("Vencido");
  });

  it("por pagar: abiertos y sin vencer", () => {
    const lista = [pedido(), pedido({ estado: "pagado" }), pedido({ vence: "2026-11-30T00:00:00Z" })];
    expect(porPagar(lista, AHORA)).toHaveLength(1);
  });
});
