import { describe, expect, it } from "vitest";
import { metadatosDeCobro } from "@/lib/cobros/vista-previa";
import type { Cobro } from "@/lib/cobros/cobro";

const cobro = (cambio: Partial<Cobro> = {}): Cobro => ({
  codigo: "Abcdefgh23",
  concepto: "Almuerzo del viernes",
  stroops: "255000000",
  estado: "abierto",
  vence: "2027-01-06T12:00:00Z",
  cobrador: { nombre: "Ana Rojas", handle: "ana" },
  ...cambio,
});

describe("vista previa del enlace de un cobro (WhatsApp)", () => {
  it("dice quién cobra, cuánto y por qué", () => {
    expect(metadatosDeCobro(cobro())).toMatchObject({
      title: "Ana Rojas te cobra $ 25,50 · PrimerPaso",
      description: "Almuerzo del viernes. Págalo con tu cuenta de PrimerPaso, sin costo.",
      openGraph: { title: "Ana Rojas te cobra $ 25,50", description: "Almuerzo del viernes. Págalo con tu cuenta de PrimerPaso, sin costo." },
    });
  });

  it("con monto libre, nombra el concepto en lugar del monto", () => {
    expect(metadatosDeCobro(cobro({ stroops: null, concepto: "Vaquita" })).openGraph?.title).toBe("Ana Rojas te cobra «Vaquita»");
  });

  it("un cobro que ya no se puede pagar no invita a pagarlo", () => {
    expect(metadatosDeCobro(cobro({ estado: "pagado" })).description).toBe("Este cobro ya no está abierto.");
  });

  it("si no se pudo leer el cobro, usa un texto general", () => {
    expect(metadatosDeCobro(null)).toMatchObject({ title: "Pagar un cobro · PrimerPaso", description: "Abre el enlace para ver quién te cobra y cuánto." });
  });

  it("nunca se indexa en buscadores", () => {
    expect(metadatosDeCobro(cobro()).robots).toEqual({ index: false, follow: false });
    expect(metadatosDeCobro(null).robots).toEqual({ index: false, follow: false });
  });
});
