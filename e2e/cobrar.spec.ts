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

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

test("crear un cobro, compartirlo por WhatsApp y cancelarlo después de confirmar", async ({ page, context }, info) => {
  await entrar(context);
  const pedidos = await simular(page);
  await page.goto("/app/cobrar");
  await page.getByLabel("¿Por qué cobras?").fill("Fotocopias del parcial");
  await page.getByLabel("Monto (opcional)").fill("12,5");
  await page.getByText("1 día", { exact: true }).click();
  await page.getByRole("button", { name: "Crear cobro" }).click();

  await expect(page.getByRole("heading", { name: "Cobro listo" })).toBeVisible();
  expect(pedidos.creados).toEqual([{ concepto: "Fotocopias del parcial", monto: "12,5", dias: 1 }]);
  const whatsapp = page.getByRole("link", { name: /Enviar por WhatsApp/ });
  const texto = decodeURIComponent(new URL((await whatsapp.getAttribute("href"))!).searchParams.get("text")!);
  expect(texto).toMatch(/^Hola\. Te cobro «Fotocopias del parcial» por \$ 12,50\. Puedes pagarlo aquí, sin costo: http.*\/pagar\/Abcdefgh23$/);
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("cobro-listo.png"), fullPage: true });

  // Cancelar pide confirmación; "No" no cancela nada.
  const lista = page.getByRole("region", { name: "Tus cobros" });
  await lista.getByRole("button", { name: "Cancelar" }).click();
  const dialogo = page.getByRole("dialog", { name: "¿Cancelar el cobro “Fotocopias del parcial”?" });
  await expect(dialogo.getByText("Quien tenga el enlace o el QR ya no podrá pagarlo.")).toBeVisible();
  await dialogo.getByRole("button", { name: "No, mantenerlo" }).click();
  await expect(dialogo).toBeHidden();
  expect(pedidos.cancelados).toEqual([]);

  await lista.getByRole("button", { name: "Cancelar" }).click();
  await dialogo.getByRole("button", { name: "Sí, cancelar el cobro" }).click();
  await expect(dialogo).toBeHidden();
  await expect(lista.getByText("Cancelado", { exact: true })).toBeVisible();
  expect(pedidos.cancelados).toEqual([CODIGO]);
});

test("un cobro anterior se repite con un toque: llena el concepto y el monto", async ({ page, context }) => {
  await entrar(context);
  const pedidos = await simular(page, { lista: [cobro({ estado: "pagado" }), cobro({ codigo: "Zzzzzzzz23", concepto: "Vaquita", stroops: null })] });
  await page.goto("/app/cobrar");
  const repetir = page.getByRole("group", { name: "Cobrar de nuevo" });
  await expect(repetir.getByRole("button")).toHaveCount(2);
  await repetir.getByRole("button", { name: "Almuerzo del viernes · $ 25,50" }).click();
  await expect(page.getByLabel("¿Por qué cobras?")).toHaveValue("Almuerzo del viernes");
  await expect(page.getByLabel("Monto (opcional)")).toHaveValue("25,50");
  await page.getByRole("button", { name: "Crear cobro" }).click();
  await expect(page.getByRole("heading", { name: "Cobro listo" })).toBeVisible();
  expect(pedidos.creados).toEqual([{ concepto: "Almuerzo del viernes", monto: "25,50", dias: 7 }]);
  await sinDesborde(page);
});

test("el resumen dice cuánto le pagaron en el mes y qué sigue abierto", async ({ page, context }, info) => {
  await entrar(context);
  await simular(page, { lista: [cobro()], resumen: { mes: "2026-12", cobrado: "237000000", pagos: 3, abiertos: 1, porCobrar: "255000000" } });
  await page.goto("/app/cobrar");
  const resumen = page.getByRole("region", { name: "Cobrado en Diciembre de 2026" });
  await expect(resumen.getByText("$ 23,70")).toBeVisible();
  await expect(resumen.getByText("3 pagos")).toBeVisible();
  await expect(resumen.getByText("1 cobro abierto")).toBeVisible();
  await expect(resumen.getByText("$ 25,50 por cobrar")).toBeVisible();
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("resumen.png"), fullPage: true });
});

test("sin cobros, invita con un ejemplo que llena el formulario", async ({ page, context }) => {
  await entrar(context);
  await simular(page);
  await page.goto("/app/cobrar");
  const lista = page.getByRole("region", { name: "Tus cobros" });
  await expect(lista.getByText("Cobra el almuerzo a tus compañeros")).toBeVisible();
  await lista.getByRole("button", { name: "Usar este ejemplo" }).click();
  await expect(page.getByLabel("¿Por qué cobras?")).toHaveValue("Almuerzo con compañeros");
  await expect(page.getByLabel("Monto (opcional)")).toHaveValue("25");
  await expect(page.getByLabel("¿Por qué cobras?")).toBeFocused();
  await sinDesborde(page);
});

test("la lista separa lo abierto de lo anterior y cada estado se dice con texto", async ({ page, context }) => {
  await entrar(context);
  await simular(page, {
    lista: [
      cobro(),
      cobro({ codigo: "Pagado0023", concepto: "Pasaje", estado: "pagado", pagadoPor: { nombre: "Luis Pérez", handle: "luis_p" } }),
      cobro({ codigo: "Vencido023", concepto: "Fotocopias", estado: "vencido" }),
    ],
  });
  await page.goto("/app/cobrar");
  const abiertos = page.getByRole("list", { name: "Abiertos" });
  const anteriores = page.getByRole("list", { name: "Anteriores" });
  await expect(abiertos.getByRole("listitem")).toHaveCount(1);
  await expect(abiertos.getByText("Almuerzo del viernes")).toBeVisible();
  await expect(anteriores.getByRole("listitem")).toHaveCount(2);
  await expect(anteriores.getByRole("listitem").filter({ hasText: "Pasaje" }).getByText("Pagado", { exact: true })).toBeVisible();
  await expect(anteriores.getByText("pagó Luis Pérez")).toBeVisible();
  await expect(anteriores.getByRole("listitem").filter({ hasText: "Fotocopias" }).getByText("Vencido", { exact: true })).toBeVisible();
  // Solo lo abierto se puede copiar o cancelar.
  await expect(anteriores.getByRole("button")).toHaveCount(0);
  await sinDesborde(page);
});

test("el QR del cobro se imprime en un cartel de mostrador y su texto alternativo lleva el enlace", async ({ page, context }, info) => {
  await entrar(context);
  await page.addInitScript(() => {
    window.print = () => document.body.setAttribute("data-impreso", "1");
  });
  await simular(page);
  await page.goto("/app/cobrar");
  await page.getByLabel("¿Por qué cobras?").fill("Fotocopias del parcial");
  await page.getByLabel("Monto (opcional)").fill("3");
  await page.getByRole("button", { name: "Crear cobro" }).click();

  // En la pantalla, el QR dice a dónde lleva.
  await expect(page.getByRole("img", { name: /^QR para pagar “Fotocopias del parcial”: http.*\/pagar\/Abcdefgh23$/ }).first()).toBeVisible();

  await page.getByRole("button", { name: "Imprimir QR" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-impreso", "1");
  await page.emulateMedia({ media: "print" });
  const cartel = page.getByRole("region", { name: "Cartel para imprimir" });
  await expect(cartel.getByText("Escanea para pagar")).toBeVisible();
  await expect(cartel.getByText("Fotocopias del parcial", { exact: true })).toBeVisible();
  await expect(cartel.getByText("$ 3,00")).toBeVisible();
  await expect(cartel.getByText("Ana Rojas · @ana")).toBeVisible();
  // Al imprimir solo sale el cartel.
  await expect(page.getByRole("heading", { name: "Cobro listo" })).toBeHidden();
  await page.screenshot({ path: info.outputPath("cartel.png"), fullPage: true });
  await page.emulateMedia({ media: "screen" });
  await expect(cartel).toBeHidden();
});
