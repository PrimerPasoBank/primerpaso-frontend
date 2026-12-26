import { describe, expect, it } from "vitest";
import { PALABRAS, SECCIONES } from "@/lib/negocio/textos";

describe("glosario", () => {
  const secciones = Object.values(SECCIONES);

  it("cada sección tiene una ruta y un nombre únicos dentro de /app", () => {
    expect(new Set(secciones.map((s) => s.href)).size).toBe(secciones.length);
    expect(new Set(secciones.map((s) => s.nombre)).size).toBe(secciones.length);
    for (const s of secciones) expect(s.href).toMatch(/^\/app(\/[a-z]+)?$/);
  });

  it("las descripciones son una frase corta y terminan en punto", () => {
    for (const s of secciones) {
      expect(s.detalle.length).toBeLessThanOrEqual(120);
      expect(s.detalle).toMatch(/\.$/);
    }
  });

  it("ninguna palabra para el cliente repite el término interno", () => {
    for (const [interno, cliente] of Object.entries(PALABRAS)) {
      // Estos términos internos ya son palabras de todos los días.
      if (["cuota", "cobro", "pedido", "garante"].includes(interno)) continue;
      expect(cliente).not.toMatch(new RegExp(`(^|\\s)${interno}(\\s|$)`, "i"));
    }
  });
});
