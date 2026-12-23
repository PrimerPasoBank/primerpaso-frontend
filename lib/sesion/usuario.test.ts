import { describe, expect, it } from "vitest";
import { cierreDeStaff, destinoPara, type UsuarioDeSesion } from "@/lib/sesion/usuario";

const base: UsuarioDeSesion = {
  id: "u1",
  email: "a@example.test",
  fullName: null,
  handle: "ana",
  role: "personal",
  esStaff: false,
  estudiante: null,
  kycStatus: null,
  kycMotivo: null,
  wallet: "GABC",
  sesion: { aal: "aal1", metodos: [] },
  mfaConfigurado: false,
  pasoPendiente: null,
  staff: { ok: true },
  exigirMfa: false,
};
const staff: UsuarioDeSesion = { ...base, role: "operator", esStaff: true };

describe("destinoPara", () => {
  it("sin sesión va a ingresar", () => {
    expect(destinoPara(null, "app")).toBe("/ingresar");
    expect(destinoPara(null, "panel")).toBe("/ingresar");
  });

  it("con el registro a medias vuelve al registro", () => {
    expect(destinoPara({ ...base, pasoPendiente: "usuario" }, "app")).toBe("/registro");
  });

  it("cada uno queda en su zona: clientes en /app y el equipo en /panel", () => {
    expect(destinoPara(base, "app")).toBeNull();
    expect(destinoPara(base, "panel")).toBe("/app");
    expect(destinoPara(staff, "panel")).toBeNull();
    expect(destinoPara(staff, "app")).toBe("/panel");
  });
});

describe("cierreDeStaff", () => {
  it("cierra la sesión vencida y la que entró con Google", () => {
    expect(cierreDeStaff({ ...staff, staff: { ok: false, codigo: "SESION_VENCIDA" } })).toBe("sesion_vencida");
    expect(cierreDeStaff({ ...staff, staff: { ok: false, codigo: "STAFF_SIN_GOOGLE" } })).toBe("staff_google");
  });

  it("si solo falta el MFA no cierra: el panel lo pide", () => {
    expect(cierreDeStaff({ ...staff, staff: { ok: false, codigo: "MFA_REQUERIDO" } })).toBeNull();
    expect(cierreDeStaff(staff)).toBeNull();
  });
});
