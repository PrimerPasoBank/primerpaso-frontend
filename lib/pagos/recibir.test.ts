import { describe, expect, it } from "vitest";
import { archivoQr, enlaceParaRecibir, mensajeParaRecibir } from "@/lib/pagos/recibir";

const O = "https://app.ejemplo.bo";

describe("enlaceParaRecibir", () => {
  it("lleva a Enviar con el @usuario", () => {
    expect(enlaceParaRecibir(O, "ana")).toBe("https://app.ejemplo.bo/app/enviar?a=ana");
  });

  it("agrega el monto solo si es válido", () => {
    expect(enlaceParaRecibir(O, "ana", "10,50")).toBe("https://app.ejemplo.bo/app/enviar?a=ana&monto=10%2C50");
    expect(enlaceParaRecibir(O, "ana", "10,")).toBe("https://app.ejemplo.bo/app/enviar?a=ana&monto=10");
    expect(enlaceParaRecibir(O, "ana", "0")).toBe("https://app.ejemplo.bo/app/enviar?a=ana");
    expect(enlaceParaRecibir(O, "ana", "abc")).toBe("https://app.ejemplo.bo/app/enviar?a=ana");
  });
});

describe("mensaje y archivo", () => {
  it("el mensaje dice cuánto si hay monto", () => {
    expect(mensajeParaRecibir("ana", "L", "5")).toBe("Envíame $ 5 por PrimerPaso a @ana: L");
    expect(mensajeParaRecibir("ana", "L")).toBe("Envíame por PrimerPaso a @ana: L");
  });

  it("el archivo lleva usuario y monto", () => {
    expect(archivoQr("ana")).toBe("primerpaso-ana.png");
    expect(archivoQr("ana", "10,5")).toBe("primerpaso-ana-10,5.png");
  });
});
