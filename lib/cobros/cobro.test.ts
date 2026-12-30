import { describe, expect, it } from "vitest";
import { cierreDeCobro, enlaceDeCobro, plazoDeCobro, enlaceWhatsApp, etiquetaDeEstado, mensajeParaCompartir, montoDeCobro, paraRepetir, resumenParaVer, separarCobros } from "@/lib/cobros/cobro";
import type { EstadoCobro } from "@/lib/cobros/cobro";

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

describe("resumen del mes en Cobrar", () => {
  const r = (cambio = {}) => ({ mes: "2026-12", cobrado: "237000000", pagos: 3, abiertos: 4, porCobrar: "350000000", ...cambio });

  it("dice cuánto le pagaron, en cuántos pagos, y cuánto falta de lo abierto", () => {
    expect(resumenParaVer(r())).toEqual({ cobrado: "$ 23,70", pagos: "3 pagos", abiertos: "4 cobros abiertos", porCobrar: "$ 35,00 por cobrar" });
  });

  it("usa el singular con uno", () => {
    expect(resumenParaVer(r({ pagos: 1, abiertos: 1 }))).toMatchObject({ pagos: "1 pago", abiertos: "1 cobro abierto" });
  });

  it("sin pagos ni abiertos lo dice con palabras, y no muestra un monto por cobrar en cero", () => {
    expect(resumenParaVer(r({ cobrado: "0", pagos: 0, abiertos: 0, porCobrar: "0" }))).toEqual({
      cobrado: "$ 0,00",
      pagos: "Todavía no te pagaron este mes",
      abiertos: "Ningún cobro abierto",
      porCobrar: null,
    });
  });

  it("si los abiertos son de monto libre, no inventa un monto por cobrar", () => {
    expect(resumenParaVer(r({ abiertos: 2, porCobrar: "0" })).porCobrar).toBeNull();
  });
});

describe("lista de cobros", () => {
  const c = (codigo: string, estado: EstadoCobro, vence = en(24)) => ({ codigo, estado, vence });

  it("separa los que se pueden pagar de los que ya terminaron, sin cambiar el orden", () => {
    const lista = [c("a", "abierto"), c("b", "pagado"), c("c", "abierto", en(-1)), c("d", "abierto"), c("e", "cancelado")];
    const { abiertos, anteriores } = separarCobros(lista, AHORA);
    expect(abiertos.map((x) => x.codigo)).toEqual(["a", "d"]);
    // Un abierto al que se le pasó la hora ya es anterior, aunque la API aún diga "abierto".
    expect(anteriores.map((x) => x.codigo)).toEqual(["b", "c", "e"]);
  });
});

describe("cobro que ya no se puede pagar", () => {
  const cobrador = { nombre: "Ana Rojas", handle: "ana" };

  it("cada estado tiene un título y dice qué hacer, con el nombre de quien cobra", () => {
    expect(cierreDeCobro({ estado: "pagado", cobrador })).toEqual({ titulo: "Este cobro ya está pagado", texto: "Si lo pagaste tú, lo ves en tus movimientos." });
    expect(cierreDeCobro({ estado: "vencido", cobrador })).toEqual({ titulo: "Este cobro venció", texto: "Pídele a Ana Rojas un cobro nuevo. No se movió dinero." });
    expect(cierreDeCobro({ estado: "cancelado", cobrador })).toEqual({
      titulo: "Este cobro fue cancelado",
      texto: "Ana Rojas lo canceló. Si todavía le debes, pídele uno nuevo.",
    });
    expect(cierreDeCobro({ estado: "rechazado", cobrador })?.texto).toBe("Rechazaste este pedido. Si cambiaste de idea, envía el dinero desde Enviar.");
  });

  it("un cobro abierto no tiene cierre", () => {
    expect(cierreDeCobro({ estado: "abierto", cobrador })).toBeNull();
  });

  it("dice cuánto tiempo queda para pagar un cobro abierto", () => {
    expect(plazoDeCobro({ estado: "abierto", vence: en(3) }, AHORA)).toBe("Puedes pagarlo durante 3 h más.");
    expect(plazoDeCobro({ estado: "abierto", vence: en(30) }, AHORA)).toBe("Puedes pagarlo durante 30 h más.");
  });

  it("sin plazo si ya venció o no está abierto", () => {
    expect(plazoDeCobro({ estado: "abierto", vence: en(-1) }, AHORA)).toBeNull();
    expect(plazoDeCobro({ estado: "pagado", vence: en(3) }, AHORA)).toBeNull();
  });
});
