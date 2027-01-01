import { describe, expect, it } from "vitest";
import {
  alSalir,
  loQueMeQueda,
  paraInvitar,
  enlaceParaEnviar,
  cifrasDelResumen,
  textoDelPlan,
  usoDelLimite,
  detalleDePedidoHecho,
  MOTIVOS_SUGERIDOS,
  motivoParaEnviar,
  aQuienPasar,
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

  it("se envía a un miembro activo con usuario, que no soy yo", () => {
    expect(enlaceParaEnviar(familia.miembros[1])).toBe("/app/enviar?a=carlos");
    expect(enlaceParaEnviar(familia.miembros[0])).toBeNull();
    expect(enlaceParaEnviar(familia.miembros[2])).toBeNull();
    expect(enlaceParaEnviar(miembro("x", { handle: null }))).toBeNull();
  });

  it("al invitar no se sugiere a quien ya está o ya fue invitado", () => {
    const sugerencias = [
      { handle: "carlos", nombre: "Carlos" },
      { handle: "luis", nombre: "Luis" },
      { handle: "lucia", nombre: "Lucía" },
    ];
    expect(paraInvitar(sugerencias, familia)).toEqual([{ handle: "lucia", nombre: "Lucía" }]);
  });

  it("solo se pide a miembros activos que no soy yo", () => {
    expect(aQuienPedir(familia).map((m) => m.handle)).toEqual(["carlos"]);
    expect(aQuienPedir(null)).toEqual([]);
  });
});

describe("plan Familia", () => {
  const plan = { nombre: "Familia", precioCentavos: 299, enPiloto: true, cobroMensual: 0 };
  it("en el piloto es gratis y dice cuánto costará", () => {
    expect(textoDelPlan(plan, 5)).toEqual({ precio: "Gratis durante el piloto", detalle: "Después, US$ 2,99 al mes para toda la familia, hasta 5 personas." });
  });

  it("fuera del piloto dice lo que se cobra", () => {
    expect(textoDelPlan({ ...plan, enPiloto: false, cobroMensual: 299 }, 5).precio).toBe("US$ 2,99 al mes");
  });
});

describe("límite para pedir", () => {
  it("sin límite no hay nada que mostrar", () => {
    expect(usoDelLimite(miembro("carlos"))).toBeNull();
    expect(usoDelLimite(miembro("carlos", { limite: null, usado: null }))).toBeNull();
  });

  it("muestra lo usado frente al límite, y cuánto queda", () => {
    expect(usoDelLimite(miembro("carlos", { limite: "500000000", usado: "120000000" }))).toEqual({
      texto: "$ 12,00 de $ 50,00 este mes",
      porcentaje: 24,
      agotado: false,
    });
  });

  it("al pasarse o llegar al tope queda en 100 y agotado", () => {
    expect(usoDelLimite(miembro("carlos", { limite: "500000000", usado: "600000000" }))).toMatchObject({ porcentaje: 100, agotado: true });
    expect(usoDelLimite(miembro("carlos", { limite: "500000000" }))).toMatchObject({ texto: "$ 0,00 de $ 50,00 este mes", porcentaje: 0 });
  });
});

describe("lo que me queda para pedir", () => {
  it("sin límite no se muestra nada", () => {
    expect(loQueMeQueda(familia)).toBeNull();
  });

  it("con límite dice cuánto queda, o que ya lo usé", () => {
    const con = (usado: string) => ({ ...familia, miembros: [miembro("ana", { yo: true, limite: "500000000", usado }), miembro("carlos")] });
    expect(loQueMeQueda(con("120000000"))).toBe("Este mes te quedan $ 38,00 para pedir, de tu límite de $ 50,00.");
    expect(loQueMeQueda(con("500000000"))).toBe("Ya usaste tu límite de $ 50,00 de este mes. Se renueva el 1 del mes que viene.");
  });
});

describe("salir de la familia", () => {
  it("quien administra y tiene a otros debe pasar la administración antes", () => {
    expect(alSalir(familia)).toEqual({ debePasar: true, texto: "Antes de salir, elige quién va a administrar la familia." });
  });

  it("quien administra y está solo borra la familia al salir", () => {
    const sola = { ...familia, miembros: [familia.miembros[0], familia.miembros[2]] };
    expect(alSalir(sola)).toEqual({ debePasar: false, texto: "Eres la única persona: al salir, la familia se borra." });
  });

  it("la administración solo pasa a quien ya aceptó, y solo la pasa quien administra", () => {
    expect(aQuienPasar(familia).map((m) => m.id)).toEqual(["carlos"]);
    expect(aQuienPasar({ ...familia, soyDueno: false })).toEqual([]);
  });

  it("un miembro sale y la familia sigue", () => {
    expect(alSalir({ ...familia, soyDueno: false })).toEqual({ debePasar: false, texto: "Dejarás de ver a tu familia y sus pedidos. Puedes volver si te invitan otra vez." });
  });
});

describe("pedidos", () => {
  it("muestra el monto y el estado", () => {
    expect(montoDePedido(pedido())).toBe("$ 50,00");
    expect(etiquetaDePedido(pedido(), AHORA)).toEqual({ txt: "Esperando · vence en 2 días", tono: "brand" });
    expect(etiquetaDePedido(pedido({ estado: "rechazado" }), AHORA).tono).toBe("coral");
    expect(etiquetaDePedido(pedido({ vence: "2026-11-30T00:00:00Z" }), AHORA).txt).toBe("Vencido");
  });

  it("lo que pedí dice a quién y, si lo rechazó con motivo, por qué", () => {
    expect(detalleDePedidoHecho(pedido({ para: { nombre: "Carlos", handle: "carlos" } }))).toBe("A Carlos");
    expect(detalleDePedidoHecho(pedido({ estado: "rechazado", motivo: "Ahora no puedo", para: { nombre: "Carlos", handle: "carlos" } }))).toBe(
      "A Carlos · “Ahora no puedo”",
    );
    expect(detalleDePedidoHecho(pedido({ estado: "rechazado", motivo: null, para: { nombre: "Carlos", handle: "carlos" } }))).toBe("A Carlos");
  });

  it("por pagar: abiertos y sin vencer", () => {
    const lista = [pedido(), pedido({ estado: "pagado" }), pedido({ vence: "2026-11-30T00:00:00Z" })];
    expect(porPagar(lista, AHORA)).toHaveLength(1);
  });
});

describe("motivo del rechazo", () => {
  it("es opcional: vacío no se envía, y se recorta a 140 letras", () => {
    expect(motivoParaEnviar("   ")).toBeUndefined();
    expect(motivoParaEnviar("  Ya te pasé ayer ")).toBe("Ya te pasé ayer");
    expect(motivoParaEnviar("a".repeat(200))).toHaveLength(140);
  });

  it("las sugerencias son cortas y caben", () => {
    expect(MOTIVOS_SUGERIDOS.length).toBeGreaterThanOrEqual(3);
    for (const m of MOTIVOS_SUGERIDOS) expect(m.length).toBeLessThanOrEqual(40);
  });
});

describe("resumen del mes", () => {
  const r = { mes: "2026-12", envios: 3, movido: "160000000", pedidos: 3, pagados: 1, rechazados: 1 };
  it("dice cuánto se movió, en cuántos envíos y cómo van los pedidos", () => {
    expect(cifrasDelResumen(r)).toEqual([
      { valor: "$ 16,00", etiqueta: "enviados entre ustedes en 3 envíos" },
      { valor: "1", etiqueta: "pagados de 3 pedidos" },
      { valor: "1", etiqueta: "pedidos rechazados" },
    ]);
  });

  it("en singular con un solo envío, y sin fila de rechazados si no hubo", () => {
    const c = cifrasDelResumen({ ...r, envios: 1, rechazados: 0 });
    expect(c[0].etiqueta).toBe("enviados entre ustedes en 1 envío");
    expect(c).toHaveLength(2);
  });

  it("un mes sin movimiento no tiene cifras", () => {
    expect(cifrasDelResumen({ ...r, envios: 0, movido: "0", pedidos: 0, pagados: 0, rechazados: 0 })).toEqual([]);
  });
});
