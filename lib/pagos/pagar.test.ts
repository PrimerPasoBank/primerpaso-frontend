import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.fn();
const firmar = vi.fn();
vi.mock("@/lib/comun/cliente", () => ({ api }));
vi.mock("@/lib/cuenta/passkey", () => ({
  firmarConPasskey: firmar,
  mensajeDePasskey: () => "Cancelaste la passkey",
}));
const { pagarConPasskey } = await import("@/lib/pagos/pagar");

const PEDIDO = { desafio: "d", credencialId: "c", rpId: "localhost" };
const preparado = (cambio = {}) => async () => ({ id: "t1", estado: "pending" as const, passkey: PEDIDO, ...cambio });

beforeEach(() => {
  vi.resetAllMocks();
  firmar.mockResolvedValue({ authenticatorData: "a", clientDataJSON: "b", signature: "c" });
});

describe("pagar con passkey", () => {
  it("firma y confirma el envío preparado", async () => {
    api.mockResolvedValue({ id: "t1", estado: "confirmed", link: "l" });
    expect(await pagarConPasskey(preparado())).toEqual({ id: "t1", estado: "confirmed", link: "l" });
    expect(firmar).toHaveBeenCalledWith(PEDIDO);
    expect(api).toHaveBeenCalledWith("/api/pagos/enviar", { id: "t1", asercion: expect.any(Object) });
  });

  it("un envío ya resuelto (reintento con la misma clave) no se vuelve a firmar", async () => {
    expect(await pagarConPasskey(preparado({ estado: "confirmed" }))).toMatchObject({ estado: "confirmed" });
    expect(firmar).not.toHaveBeenCalled();
  });

  it("antes de firmar, un error dice que el dinero no se movió", async () => {
    await expect(pagarConPasskey(async () => { throw new Error("Este cobro venció."); })).rejects.toThrow(
      "Este cobro venció. Tu dinero no se movió.",
    );
    firmar.mockRejectedValue(new Error("NotAllowedError"));
    await expect(pagarConPasskey(preparado())).rejects.toThrow("Cancelaste la passkey. Tu dinero no se movió.");
    await expect(pagarConPasskey(preparado({ passkey: null }))).rejects.toThrow("crea tu cuenta con passkey");
  });

  it("si falla después de firmar, queda pendiente para seguirlo: pudo haber salido", async () => {
    api.mockRejectedValue(new Error("sin conexión"));
    expect(await pagarConPasskey(preparado())).toEqual({ id: "t1", estado: "pending" });
  });
});
