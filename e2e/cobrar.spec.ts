// Cobrar: crear un cobro, compartirlo (WhatsApp, enlace, QR para imprimir),
// repetir uno anterior, ver lo cobrado del mes y cancelar con confirmación.
import { expect, test, type Page } from "@playwright/test";
import { entrar } from "./sesion";

const CODIGO = "Abcdefgh23";
const en = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString();
const cobro = (cambio = {}) => ({
  codigo: CODIGO,
  concepto: "Almuerzo del viernes",
  stroops: "255000000",
  estado: "abierto",
  vence: en(7),
  cobrador: { nombre: "Ana Rojas", handle: "ana" },
  creado: en(-1),
  pagadoEn: null,
  pagadoPor: null,
  ...cambio,
});
const RESUMEN = { mes: "2026-12", cobrado: "0", pagos: 0, abiertos: 0, porCobrar: "0" };

/** Simula la API de cobros; devuelve lo que la página pidió crear o cancelar. */
async function simular(page: Page, { lista = [] as object[], resumen = RESUMEN } = {}) {
  const pedidos = { creados: [] as Record<string, unknown>[], cancelados: [] as string[] };
  let cobros = [...lista];
  await page.route("**/api/**", async (route) => {
    const req = route.request();
    const ruta = new URL(req.url()).pathname;
    if (ruta === "/api/cobros" && req.method() === "POST") {
      const datos = req.postDataJSON();
      pedidos.creados.push(datos);
      const nuevo = cobro({ concepto: datos.concepto, stroops: datos.monto ? String(Math.round(Number(String(datos.monto).replace(",", ".")) * 1e7)) : null });
      cobros = [nuevo, ...cobros];
      return route.fulfill({ status: 201, json: { cobro: nuevo } });
    }
    if (ruta === "/api/cobros") return route.fulfill({ json: { cobros } });
    if (ruta === "/api/cobros/resumen") return route.fulfill({ json: { resumen } });
    const cancelar = ruta.match(/^\/api\/cobros\/(\w+)\/cancelar$/);
    if (cancelar) {
      pedidos.cancelados.push(cancelar[1]);
      cobros = cobros.map((c) => ((c as { codigo: string }).codigo === cancelar[1] ? { ...c, estado: "cancelado" } : c));
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ json: {} });
  });
  return pedidos;
}

test("copiar el enlace muestra que se copió y después vuelve a ofrecer copiar", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await entrar(context);
  await simular(page, { lista: [cobro()] });
  await page.goto("/app/cobrar");
  const boton = page.getByRole("button", { name: "Copiar enlace" }).first();
  await boton.click();
  await expect(page.getByRole("button", { name: "Enlace copiado" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/pagar\/Abcdefgh23$/);
  await expect(page.getByRole("button", { name: "Copiar enlace" }).first()).toBeVisible({ timeout: 5_000 });
});
