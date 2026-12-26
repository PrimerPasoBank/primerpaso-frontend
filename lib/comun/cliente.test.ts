import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.ejemplo.test/");
const { api } = await import("@/lib/comun/cliente");

const respuesta = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("llama al backend configurado, con la cookie de sesión y sin caché", async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta(200, { ok: true }));
    vi.stubGlobal("fetch", fetch);
    expect(await api("/api/cuenta/resumen")).toEqual({ ok: true });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.ejemplo.test/api/cuenta/resumen");
    expect(init).toMatchObject({ method: "GET", credentials: "include", cache: "no-store" });
  });

  it("manda JSON con POST cuando hay cuerpo", async () => {
    const fetch = vi.fn().mockResolvedValue(respuesta(200, {}));
    vi.stubGlobal("fetch", fetch);
    await api("/api/pagos/preparar", { monto: "1" });
    expect(fetch.mock.calls[0][1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monto: "1" }),
    });
  });

  it("muestra el mensaje del backend cuando falla", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta(429, { error: "Demasiados intentos" })));
    await expect(api("/api/auth/login", {})).rejects.toThrow("Demasiados intentos");
  });

  it("sin conexión dice qué revisar en vez de 'Failed to fetch'", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(api("/api/cuenta/resumen")).rejects.toThrow("No hay conexión. Revisa tu internet e intenta de nuevo");
  });

  it("si el servidor falla sin mensaje, pide intentar más tarde", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 502 })));
    await expect(api("/api/cuenta/resumen")).rejects.toThrow("Intenta de nuevo en unos minutos");
  });
});
