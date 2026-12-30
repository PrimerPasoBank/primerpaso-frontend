import { describe, expect, it } from "vitest";
import { ingresarYVolver, registroYVolver, rutaDeVuelta } from "@/lib/sesion/volver";

describe("vuelta después de ingresar", () => {
  it("acepta la página de un cobro y las secciones de la cuenta", () => {
    expect(rutaDeVuelta("/pagar/Abcdefgh23")).toBe("/pagar/Abcdefgh23");
    expect(rutaDeVuelta("/app")).toBe("/app");
    expect(rutaDeVuelta("/app/cobrar")).toBe("/app/cobrar");
    expect(rutaDeVuelta("/app/enviar?a=ana_rojas")).toBe("/app/enviar?a=ana_rojas");
    expect(rutaDeVuelta("/app/enviar?a=ana&monto=10%2C50")).toBe("/app/enviar?a=ana&monto=10%2C50");
  });

  it.each([
    ["otro sitio", "https://malo.example/pagar/Abcdefgh23"],
    ["otro sitio sin esquema", "//malo.example/app"],
    ["una ruta con barra invertida", "/\\malo.example"],
    ["un código inválido", "/pagar/corto"],
    ["una ruta con más partes", "/pagar/Abcdefgh23/../../x"],
    ["el panel del equipo", "/panel"],
    ["nada", ""],
    ["Enviar con otros parámetros", "/app/enviar?a=ana&volver=https://malo.example"],
    ["Enviar con un monto raro", "/app/enviar?a=ana&monto=1e9"],
  ])("rechaza %s", (_, ruta) => {
    expect(rutaDeVuelta(ruta)).toBeNull();
  });

  it("arma el enlace de ingreso con la vuelta codificada", () => {
    expect(ingresarYVolver("/pagar/Abcdefgh23")).toBe("/ingresar?volver=%2Fpagar%2FAbcdefgh23");
  });

  it("arma el enlace de registro con la vuelta, para pagar apenas termine", () => {
    expect(registroYVolver("/pagar/Abcdefgh23")).toBe("/registro?volver=%2Fpagar%2FAbcdefgh23");
  });
});
