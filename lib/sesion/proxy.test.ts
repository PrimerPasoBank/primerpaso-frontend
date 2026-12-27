import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";

vi.mock("@/lib/comun/url-api", () => ({ API_URL: "http://localhost:3100" }));

afterEach(() => {
  vi.unstubAllGlobals();
});

it("pasa al render y al navegador las cookies renovadas por el backend", async () => {
  const activada = "sesion=nueva; Path=/; HttpOnly; SameSite=Lax";
  const eliminada = "sesion.1=; Path=/; Max-Age=0";
  const respuesta = new Response(null, {
    status: 204,
    headers: [["Set-Cookie", activada], ["Set-Cookie", eliminada]],
  });
  const fetchBackend = vi.fn().mockResolvedValue(respuesta);
  vi.stubGlobal("fetch", fetchBackend);
  const request = new NextRequest("http://localhost:3000/app", {
    headers: { cookie: "sesion=anterior; sesion.1=fragmento" },
  });

  const resultado = await proxy(request);

  expect(fetchBackend).toHaveBeenCalledWith("http://localhost:3100/api/auth/refresh", expect.objectContaining({
    headers: { cookie: "sesion=anterior; sesion.1=fragmento" },
  }));
  expect(resultado.headers.get("x-middleware-request-cookie")).toBe("sesion=nueva");
  expect(resultado.headers.getSetCookie()).toEqual([activada, eliminada]);
});
