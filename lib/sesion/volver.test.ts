import { describe, expect, it } from "vitest";
import { ingresarYVolver, rutaDeVuelta } from "@/lib/sesion/volver";

describe("vuelta después de ingresar", () => {
  it("acepta la página de un cobro y las secciones de la cuenta", () => {
    expect(rutaDeVuelta("/pagar/Abcdefgh23")).toBe("/pagar/Abcdefgh23");
    expect(rutaDeVuelta("/app")).toBe("/app");
    expect(rutaDeVuelta("/app/cobrar")).toBe("/app/cobrar");
  });

  it.each([
    ["otro sitio", "https://malo.example/pagar/Abcdefgh23"],
    ["otro sitio sin esquema", "//malo.example/app"],
    ["una ruta con barra invertida", "/\\malo.example"],
    ["un código inválido", "/pagar/corto"],
    ["una ruta con más partes", "/pagar/Abcdefgh23/../../x"],
    ["el panel del equipo", "/panel"],
    ["nada", ""],
  ])("rechaza %s", (_, ruta) => {
    expect(rutaDeVuelta(ruta)).toBeNull();
  });

  it("arma el enlace de ingreso con la vuelta codificada", () => {
    expect(ingresarYVolver("/pagar/Abcdefgh23")).toBe("/ingresar?volver=%2Fpagar%2FAbcdefgh23");
  });
});
