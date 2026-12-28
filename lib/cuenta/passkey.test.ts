import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/comun/cliente", () => ({ api: vi.fn() }));
const { WebAuthnError } = await import("@simplewebauthn/browser");
const { mensajeDePasskey } = await import("@/lib/cuenta/passkey");

const dom = (name: string) => Object.assign(new Error("x"), { name });
const deLibreria = (name: string) => new WebAuthnError({ message: "x", code: "ERROR_PASSTHROUGH_SEE_CAUSE_PROPERTY", cause: dom(name) });

describe("mensajeDePasskey", () => {
  it("cancelar o dejar pasar el tiempo invita a reintentar", () => {
    expect(mensajeDePasskey(dom("NotAllowedError"))).toMatch(/^Cancelaste la passkey o se acabó el tiempo/);
    expect(mensajeDePasskey(deLibreria("NotAllowedError"))).toMatch(/Vuelve a intentarlo/);
    expect(mensajeDePasskey(dom("AbortError"))).toMatch(/Se interrumpió/);
  });

  it("explica los casos que no se arreglan reintentando", () => {
    expect(mensajeDePasskey(dom("NotSupportedError"))).toMatch(/Chrome, Edge o Safari/);
    expect(mensajeDePasskey(dom("SecurityError"))).toMatch(/dirección de siempre/);
    expect(mensajeDePasskey(deLibreria("InvalidStateError"))).toMatch(/ya está creada/);
  });

  it("otros errores conservan su mensaje y nunca queda vacío", () => {
    expect(mensajeDePasskey(new Error("Sin conexión"))).toBe("Sin conexión");
    expect(mensajeDePasskey(deLibreria("UnknownError"))).toBe("No se pudo usar tu passkey. Vuelve a intentarlo.");
    expect(mensajeDePasskey("raro")).toBe("No se pudo usar tu passkey.");
  });
});
