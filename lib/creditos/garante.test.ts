import { describe, expect, it } from "vitest";
import { garanteParaEnviar, garantePorDefecto, origenDelGarante, type GarantePosible } from "@/lib/creditos/garante";

const g = (id: string, puede: boolean): GarantePosible => ({ id, nombre: id, handle: id, puede, motivo: puede ? null : "Primero tiene que verificar su identidad" });

describe("garante de la solicitud", () => {
  it("viene elegido el primer familiar que puede; si no hay, la invitación", () => {
    expect(garantePorDefecto([g("sofia", false), g("carlos", true)])).toBe("carlos");
    expect(garantePorDefecto([g("sofia", false)])).toBe("invitacion");
    expect(garantePorDefecto([])).toBe("invitacion");
  });

  it("solo se manda un familiar que puede respaldar", () => {
    const lista = [g("carlos", true), g("sofia", false)];
    expect(garanteParaEnviar("carlos", lista)).toBe("carlos");
    expect(garanteParaEnviar("sofia", lista)).toBeUndefined();
    expect(garanteParaEnviar("invitacion", lista)).toBeUndefined();
    expect(garanteParaEnviar("alguien", lista)).toBeUndefined();
  });

  it("dice de dónde salió el garante", () => {
    expect(origenDelGarante("family")).toBe("de tu familia");
    expect(origenDelGarante("invitation")).toBe("por invitación");
    expect(origenDelGarante(null)).toBeNull();
  });
});
