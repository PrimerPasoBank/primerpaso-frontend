import { describe, expect, it } from "vitest";
import { iniciales, limpiarMonto, montosRapidos, revisarMonto, textoDeRecibo, todoComoTexto, type ReciboEnvio } from "@/lib/pagos/enviar";

const USD = 10_000_000n;

describe("limpiarMonto (teclado de monto)", () => {
  it("deja números, un separador mostrado como coma y 2 decimales", () => {
    expect(limpiarMonto("20")).toBe("20");
    expect(limpiarMonto("20.5")).toBe("20,5");
    expect(limpiarMonto("20,505")).toBe("20,50");
    expect(limpiarMonto("1.000,50")).toBe("1,00");
    expect(limpiarMonto(",5")).toBe("0,5");
    expect(limpiarMonto("$ 12a")).toBe("12");
  });

  it("no deja más de 8 cifras enteras", () => {
    expect(limpiarMonto("1234567890")).toBe("12345678");
    expect(limpiarMonto("1234567890,12")).toBe("12345678,12");
  });
});

describe("revisarMonto (validación en vivo)", () => {
  it("vacío o cero no muestra error todavía", () => {
    expect(revisarMonto("", USD)).toEqual({ ok: false, error: "" });
    expect(revisarMonto("0", USD)).toEqual({ ok: false, error: "" });
  });

  it("acepta la coma final mientras se escribe y convierte exacto", () => {
    expect(revisarMonto("20,", 100n * USD)).toEqual({ ok: true, stroops: 20n * USD });
    expect(revisarMonto("20,5", 100n * USD)).toEqual({ ok: true, stroops: 205n * USD / 10n });
  });

  it("avisa si no alcanza el saldo, justo hasta el último centavo", () => {
    expect(revisarMonto("25,50", 255n * USD / 10n)).toMatchObject({ ok: true });
    expect(revisarMonto("25,51", 255n * USD / 10n)).toEqual({ ok: false, error: "Tienes $ 25,50. Escribe un monto menor" });
    expect(revisarMonto("1000", null)).toMatchObject({ ok: true });
  });
});

describe("montosRapidos", () => {
  it("muestra solo los que alcanzan y Todo con el saldo cortado al centavo", () => {
    expect(montosRapidos(125_678_901n)).toEqual([
      { txt: "$ 5", valor: "5" },
      { txt: "$ 10", valor: "10" },
      { txt: "Todo", valor: "12,56" },
    ]);
    expect(montosRapidos(0n)).toEqual([]);
    expect(montosRapidos(null).map((m) => m.txt)).toEqual(["$ 5", "$ 10", "$ 20"]);
  });

  it("todoComoTexto nunca redondea hacia arriba", () => {
    expect(todoComoTexto(99_999n)).toBe("0,00");
    expect(todoComoTexto(255_999_999n)).toBe("25,59");
  });
});

describe("iniciales", () => {
  it("toma nombre y apellido, o las dos primeras letras del usuario", () => {
    expect(iniciales("Ana Rojas")).toBe("AR");
    expect(iniciales("  luis  pérez mamani")).toBe("LP");
    expect(iniciales("@luis_p")).toBe("LP");
    expect(iniciales("@carla")).toBe("CA");
    expect(iniciales("")).toBe("?");
  });
});

describe("textoDeRecibo", () => {
  const r: ReciboEnvio = {
    id: "x",
    codigo: "PP-1A2B3C4D",
    rol: "enviado",
    estado: "confirmed",
    stroops: "255000000",
    costoStroops: "0",
    nota: "Almuerzo",
    fecha: "2026-12-28T12:00:06Z",
    de: { nombre: "Ana Rojas", handle: "ana" },
    para: { nombre: "Luis Pérez", handle: "luis" },
  };

  it("dice quién, cuánto, la nota, la fecha y el código", () => {
    expect(textoDeRecibo(r, "28 dic, 08:00")).toBe("Envié $ 25,50 a Luis Pérez con PrimerPaso.\nNota: Almuerzo\nFecha: 28 dic, 08:00\nCódigo: PP-1A2B3C4D");
  });

  it("desde quien recibe y sin nota", () => {
    expect(textoDeRecibo({ ...r, rol: "recibido", nota: null }, "hoy")).toBe("Recibí $ 25,50 de Ana Rojas con PrimerPaso.\nFecha: hoy\nCódigo: PP-1A2B3C4D");
  });
});
