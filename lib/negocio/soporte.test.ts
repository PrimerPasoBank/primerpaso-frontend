import { describe, expect, it } from "vitest";
import { contactosDe } from "@/lib/negocio/soporte";

describe("contactosDe", () => {
  it("arma los enlaces de correo y WhatsApp", () => {
    expect(contactosDe({ correo: " ayuda@ejemplo.bo ", whatsapp: "+591 700-00000" })).toEqual([
      { tipo: "correo", texto: "ayuda@ejemplo.bo", href: "mailto:ayuda@ejemplo.bo" },
      { tipo: "whatsapp", texto: "WhatsApp +59170000000", href: "https://wa.me/59170000000" },
    ]);
  });

  it("sin configurar o mal escrito, no inventa contactos", () => {
    expect(contactosDe({})).toEqual([]);
    expect(contactosDe({ correo: "no-es-correo", whatsapp: "123" })).toEqual([]);
  });
});
