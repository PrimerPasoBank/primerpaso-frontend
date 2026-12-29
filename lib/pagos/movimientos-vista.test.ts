import { describe, expect, it } from "vitest";
import { filaConTecla, filtrando, iconoDe, ICONOS, mesDe, moverMes, nombreDelMes, urlDeLista, vacioDe, VISTA_INICIAL } from "@/lib/pagos/movimientos-vista";

describe("urlDeLista", () => {
  it("sin filtros pide la lista de siempre", () => {
    expect(urlDeLista(VISTA_INICIAL)).toBe("/api/movimientos");
    expect(urlDeLista(VISTA_INICIAL, "0001-01")).toBe("/api/movimientos?antesDe=0001-01");
  });

  it("agrega filtro, búsqueda limpia y cursor, codificados", () => {
    expect(urlDeLista({ filtro: "salidas", q: "  Ana & Luis " }, "0009-01")).toBe("/api/movimientos?filtro=salidas&q=Ana+%26+Luis&antesDe=0009-01");
    expect(urlDeLista({ filtro: "todos", q: "x".repeat(60) })).toBe(`/api/movimientos?q=${"x".repeat(40)}`);
  });

  it("sabe cuándo hay algo filtrando", () => {
    expect(filtrando(VISTA_INICIAL)).toBe(false);
    expect(filtrando({ filtro: "todos", q: "   " })).toBe(false);
    expect(filtrando({ filtro: "credito", q: "" })).toBe(true);
  });
});

describe("vacioDe", () => {
  it("cada filtro explica por qué está vacío", () => {
    expect(vacioDe({ filtro: "salidas", q: "" }).titulo).toBe("Todavía no enviaste dinero");
    expect(vacioDe({ filtro: "entradas", q: "" }).titulo).toBe("Todavía no te entró dinero");
    expect(vacioDe({ filtro: "credito", q: "" }).titulo).toBe("Aún no tienes movimientos de crédito");
    expect(vacioDe(VISTA_INICIAL).titulo).toBe("Todavía no tienes movimientos");
  });

  it("una búsqueda sin resultados dice qué se buscó", () => {
    expect(vacioDe({ filtro: "salidas", q: " pasaje " })).toMatchObject({ titulo: "Nada coincide con “{0}”", datos: { 0: "pasaje" } });
  });
});

describe("iconoDe", () => {
  it("usa el tipo y, sin tipo, el signo del monto", () => {
    expect(iconoDe({ tipo: "cuota_pagada", stroops: "-1" })).toEqual({ icono: "cuota", alt: "Cuota" });
    expect(iconoDe({ stroops: "-5" }).icono).toBe("sale");
    expect(iconoDe({ stroops: "5" }).icono).toBe("entra");
  });

  it("todos los íconos tienen texto alternativo", () => {
    for (const { alt } of Object.values(ICONOS)) expect(alt.length).toBeGreaterThan(2);
  });
});

describe("meses", () => {
  it("mesDe usa la hora de La Paz", () => {
    expect(mesDe(new Date("2027-01-01T03:59:00Z"))).toBe("2026-12");
    expect(mesDe(new Date("2027-01-01T04:00:00Z"))).toBe("2027-01");
  });

  it("moverMes cruza el año en los dos sentidos", () => {
    expect(moverMes("2027-01", -1)).toBe("2026-12");
    expect(moverMes("2026-12", 1)).toBe("2027-01");
    expect(moverMes("2026-12", -12)).toBe("2025-12");
  });

  it("nombreDelMes en español y en inglés", () => {
    expect(nombreDelMes("2026-12")).toBe("Diciembre de 2026");
    expect(nombreDelMes("2027-01", "en")).toBe("January 2027");
  });
});

describe("filaConTecla", () => {
  it("las flechas mueven de a una sin dar la vuelta", () => {
    expect(filaConTecla(0, 3, "ArrowDown")).toBe(1);
    expect(filaConTecla(2, 3, "ArrowDown")).toBe(2);
    expect(filaConTecla(0, 3, "ArrowUp")).toBe(0);
  });

  it("Inicio y Fin van a los extremos; otras teclas no son de la lista", () => {
    expect(filaConTecla(1, 3, "Home")).toBe(0);
    expect(filaConTecla(1, 3, "End")).toBe(2);
    expect(filaConTecla(1, 3, "Enter")).toBeNull();
    expect(filaConTecla(0, 0, "ArrowDown")).toBeNull();
  });
});
