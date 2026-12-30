import { describe, expect, it } from "vitest";
import { enlaceDeCobro, enlaceWhatsApp, etiquetaDeEstado, mensajeParaCompartir, montoDeCobro, paraRepetir } from "@/lib/cobros/cobro";

const AHORA = new Date("2026-12-01T12:00:00Z");
const en = (horas: number) => new Date(AHORA.getTime() + horas * 3_600_000).toISOString();

describe("cobros en la web", () => {
  it("arma el enlace sin barras repetidas", () => {
    expect(enlaceDeCobro("https://primerpaso.app/", "Abcdefgh23")).toBe("https://primerpaso.app/pagar/Abcdefgh23");
  });

  it("muestra el monto exacto o que es libre", () => {
    expect(montoDeCobro({ stroops: "255000000" })).toBe("$ 25,50");
    expect(montoDeCobro({ stroops: null })).toBe("Monto libre");
  });

  it("un cobro abierto dice cuánto le falta; si ya pasó la hora, vencido", () => {
    expect(etiquetaDeEstado({ estado: "abierto", vence: en(3) }, AHORA)).toEqual({ txt: "Abierto · vence en 3 h", tono: "brand" });
    expect(etiquetaDeEstado({ estado: "abierto", vence: en(-1) }, AHORA)).toEqual({ txt: "Vencido", tono: "neutro" });
    expect(etiquetaDeEstado({ estado: "pagado", vence: en(3) }, AHORA).txt).toBe("Pagado");
    expect(etiquetaDeEstado({ estado: "rechazado", vence: en(3) }, AHORA)).toEqual({ txt: "Rechazado", tono: "neutro" });
  });

  it("el mensaje para compartir saluda, dice por qué y cuánto, y que pagar no cuesta", () => {
    expect(mensajeParaCompartir({ concepto: "Almuerzo", stroops: "100000000" }, "https://x/pagar/A")).toBe(
      "Hola. Te cobro «Almuerzo» por $ 10,00. Puedes pagarlo aquí, sin costo: https://x/pagar/A",
    );
  });

  it("si el monto es libre, invita a elegir cuánto pagar", () => {
    expect(mensajeParaCompartir({ concepto: "Vaquita", stroops: null }, "https://x/pagar/A")).toBe(
      "Hola. Te cobro «Vaquita». Elige cuánto pagar aquí, sin costo: https://x/pagar/A",
    );
  });

  it("el mensaje sale en el idioma de quien cobra", () => {
    expect(mensajeParaCompartir({ concepto: "Almuerzo", stroops: "100000000" }, "https://x/pagar/A", "en")).toBe(
      "Hi. I'm requesting $ 10,00 for “Almuerzo”. You can pay here, at no cost: https://x/pagar/A",
    );
    expect(mensajeParaCompartir({ concepto: "Vaquita", stroops: null }, "https://x/pagar/A", "en")).toBe(
      "Hi. I'm requesting money for “Vaquita”. Choose how much to pay here, at no cost: https://x/pagar/A",
    );
  });

  it("el enlace de WhatsApp lleva el mensaje listo, con los caracteres codificados", () => {
    expect(enlaceWhatsApp("Hola. Te cobro «Pan & café»: https://x/pagar/A?b=1")).toBe(
      "https://wa.me/?text=Hola.%20Te%20cobro%20%C2%ABPan%20%26%20caf%C3%A9%C2%BB%3A%20https%3A%2F%2Fx%2Fpagar%2FA%3Fb%3D1",
    );
  });
});

describe("repetir un cobro anterior", () => {
  const c = (concepto: string, stroops: string | null) => ({ concepto, stroops });

  it("ofrece los últimos cobros distintos, del más nuevo al más viejo, hasta 3", () => {
    const lista = [c("Almuerzo", "255000000"), c("Pasaje", "30000000"), c("Almuerzo", "255000000"), c("Vaquita", null), c("Fotocopias", "50000000")];
    expect(paraRepetir(lista)).toEqual([
      { concepto: "Almuerzo", monto: "25,50" },
      { concepto: "Pasaje", monto: "3,00" },
      { concepto: "Vaquita", monto: "" },
    ]);
  });

  it("el mismo concepto con otro monto cuenta como otro cobro", () => {
    expect(paraRepetir([c("Almuerzo", "255000000"), c("Almuerzo", "300000000")])).toHaveLength(2);
  });

  it("el monto va sin separador de miles, listo para el campo", () => {
    expect(paraRepetir([c("Matrícula", "12500000000")])).toEqual([{ concepto: "Matrícula", monto: "1250,00" }]);
  });

  it("sin cobros anteriores no ofrece nada", () => {
    expect(paraRepetir([])).toEqual([]);
  });
});
