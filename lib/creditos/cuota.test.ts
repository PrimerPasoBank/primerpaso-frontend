import { describe, expect, it } from "vitest";
import { textoProximaCuota, type ProximaCuota } from "@/lib/creditos/cuota";

const cuota = (extra: Partial<ProximaCuota> = {}): ProximaCuota => ({
  prestamoId: "l1",
  numero: 2,
  total: 6,
  vence: "2026-12-15T16:00:00Z",
  monto: 51.25,
  atrasada: false,
  dias: 5,
  ...extra,
});

describe("próxima cuota en palabras", () => {
  it("dice cuál es, cuánto y cuándo vence", () => {
    expect(textoProximaCuota(cuota())).toEqual({ titulo: "$ 51,25", detalle: "Cuota 2 de 6. Vence el 15 de diciembre, en 5 días.", tono: "neutro" });
  });

  it("avisa con color cuando faltan 3 días o menos", () => {
    expect(textoProximaCuota(cuota({ dias: 3 })).tono).toBe("pronto");
    expect(textoProximaCuota(cuota({ dias: 1 })).detalle).toMatch(/en 1 día\.$/);
  });

  it("una atrasada dice hace cuánto venció y qué hacer", () => {
    const t = textoProximaCuota(cuota({ atrasada: true, dias: 2, vence: "2026-12-08T16:00:00Z" }));
    expect(t).toEqual({
      titulo: "$ 51,25 atrasados",
      detalle: "Cuota 2 de 6. Venció el 8 de diciembre, hace 2 días. Págala hoy para cuidar tu historial.",
      tono: "atrasada",
    });
  });

  it("montos grandes con separador de miles", () => {
    expect(textoProximaCuota(cuota({ monto: 1234.5 })).titulo).toBe("$ 1.234,50");
  });
});
