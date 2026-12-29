import { afterEach, describe, expect, it, vi } from "vitest";

vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.ejemplo.test/");
const { api, descargar, nombreDeArchivo } = await import("@/lib/comun/cliente");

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

describe("descargar", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("toma el nombre de Content-Disposition sin aceptar rutas", () => {
    expect(nombreDeArchivo('attachment; filename="primerpaso-movimientos-2026-12.csv"', "x.csv")).toBe("primerpaso-movimientos-2026-12.csv");
    expect(nombreDeArchivo('attachment; filename="../../etc/passwd"', "x.csv")).toBe("x.csv");
    expect(nombreDeArchivo(null, "x.csv")).toBe("x.csv");
  });

  it("guarda el archivo con la sesión y devuelve las cabeceras", async () => {
    const clic = vi.fn();
    const enlace = { click: clic, remove: vi.fn(), href: "", download: "" };
    vi.stubGlobal("document", { createElement: () => enlace, body: { append: vi.fn() } });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:1");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const fetch = vi.fn().mockResolvedValue(new Response("a;b", { headers: { "Content-Disposition": 'attachment; filename="m.csv"', "X-Recortado": "true" } }));
    vi.stubGlobal("fetch", fetch);
    const cabeceras = await descargar("/api/movimientos/exportar?mes=2026-12", "respaldo.csv");
    expect(fetch.mock.calls[0][1]).toMatchObject({ credentials: "include" });
    expect(enlace.download).toBe("m.csv");
    expect(clic).toHaveBeenCalled();
    expect(cabeceras.get("X-Recortado")).toBe("true");
  });

  it("si el servidor rechaza, muestra su mensaje y no descarga nada", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respuesta(429, { error: "Demasiados intentos. Espera un minuto e intenta de nuevo." })));
    await expect(descargar("/api/movimientos/exportar", "x.csv")).rejects.toThrow("Demasiados intentos");
  });
});
