import { expect, test, type Page } from "@playwright/test";
import { conPasskey } from "./passkey";

const CODIGO = "Abcdefgh23";
const cobro = (cambio = {}) => ({
  codigo: CODIGO,
  concepto: "Almuerzo del viernes",
  stroops: "255000000",
  estado: "abierto",
  vence: new Date(Date.now() + 86_400_000).toISOString(),
  cobrador: { nombre: "Ana Rojas", handle: "ana" },
  ...cambio,
});

async function simular(page: Page, datos: object, user: object | null = null) {
  await page.route(`**/api/cobros/${CODIGO}`, (route) => route.fulfill({ json: { cobro: datos } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user } }));
}

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

test("sin sesión: muestra quién cobra y cuánto, y lleva a ingresar volviendo al cobro", async ({ page }, info) => {
  await simular(page, cobro());
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByRole("heading", { name: "Almuerzo del viernes" })).toBeVisible();
  await expect(page.getByText("$ 25,50")).toBeVisible();
  await expect(page.getByText("Ana Rojas")).toBeVisible();
  await expect(page.getByText(/^Puedes pagarlo durante (24 h|23 h \d+ min) más\.$/)).toBeVisible();
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("pagar.png"), fullPage: true });

  await page.getByRole("link", { name: "Ingresar para pagar" }).click();
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fpagar%2FAbcdefgh23$/);
});

test("un cobro pagado dice que ya está pagado y dónde verlo, sin botón para pagar", async ({ page }) => {
  await simular(page, cobro({ estado: "pagado" }));
  await page.goto(`/pagar/${CODIGO}`);
  const estado = page.getByRole("status");
  await expect(estado.getByRole("heading", { name: "Este cobro ya está pagado" })).toBeVisible();
  await expect(estado.getByText("Si lo pagaste tú, lo ves en tus movimientos.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ingresar para pagar" })).toHaveCount(0);
});

test("un cobro vencido dice a quién pedirle uno nuevo", async ({ page }, info) => {
  await simular(page, cobro({ estado: "vencido", vence: new Date(Date.now() - 86_400_000).toISOString() }));
  await page.goto(`/pagar/${CODIGO}`);
  const estado = page.getByRole("status");
  await expect(estado.getByRole("heading", { name: "Este cobro venció" })).toBeVisible();
  await expect(estado.getByText("Pídele a Ana Rojas un cobro nuevo. No se movió dinero.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Pagar/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Ingresar para pagar" })).toHaveCount(0);
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("vencido.png"), fullPage: true });
});

test("un cobro cancelado lo dice con el nombre de quien lo canceló", async ({ page }) => {
  await simular(page, cobro({ estado: "cancelado" }));
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByRole("heading", { name: "Este cobro fue cancelado" })).toBeVisible();
  await expect(page.getByText("Ana Rojas lo canceló. Si todavía le debes, pídele uno nuevo.")).toBeVisible();
});

test("un código que no existe muestra el error de la API", async ({ page }) => {
  await page.route(`**/api/cobros/${CODIGO}`, (route) =>
    route.fulfill({ status: 404, json: { error: "Este cobro no existe. Revisa el enlace" } }),
  );
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: null } }));
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByRole("heading", { name: "No encontramos este cobro" })).toBeVisible();
  await expect(page.getByText("Este cobro no existe. Revisa el enlace")).toBeVisible();
});

test("con sesión y monto libre: pide el monto antes de pagar", async ({ page }) => {
  await simular(page, cobro({ stroops: null, concepto: "Vaquita" }), { id: "c", handle: "carlos", esStaff: false, pasoPendiente: null });
  let pedido: Record<string, unknown> | null = null;
  await page.route(`**/api/cobros/${CODIGO}/preparar`, async (route) => {
    pedido = route.request().postDataJSON();
    await route.fulfill({ status: 409, json: { error: "Este cobro venció. Pídele uno nuevo a quien te cobra" } });
  });
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByRole("button", { name: "Pagar", exact: true })).toBeDisabled();
  await page.getByLabel("¿Cuánto pagas?").fill("12,5");
  await page.getByRole("button", { name: "Pagar", exact: true }).click();
  await expect(page.getByText("Este cobro venció. Pídele uno nuevo a quien te cobra. Tu dinero no se movió.")).toBeVisible();
  expect(pedido).toMatchObject({ monto: "12,5", clave: expect.any(String) });
  await sinDesborde(page);
});

test("el dueño del cobro no lo puede pagar", async ({ page }) => {
  await simular(page, cobro(), { id: "a", handle: "ana", esStaff: false, pasoPendiente: null });
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByText("Este cobro es tuyo.")).toBeVisible();
});

test("un pedido de dinero rechazado explica cómo enviar igual", async ({ page }) => {
  await simular(page, cobro({ estado: "rechazado", concepto: "Pasaje" }), { id: "c", handle: "carlos", esStaff: false, pasoPendiente: null });
  await page.goto(`/pagar/${CODIGO}`);
  await expect(page.getByText("Rechazaste este pedido. Si cambiaste de idea, envía el dinero desde Enviar.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pagar", exact: true })).toHaveCount(0);
});

test("con sesión: paga el cobro firmando con la passkey y ve a quién le pagó", async ({ page }, info) => {
  const passkey = await conPasskey(page);
  await simular(page, cobro(), { id: "c", handle: "carlos", esStaff: false, pasoPendiente: null });
  const pedido = passkey.pedido();
  let enviado: Record<string, unknown> | null = null;
  await page.route(`**/api/cobros/${CODIGO}/preparar`, (route) => route.fulfill({ json: { id: "t1", estado: "pending", passkey: pedido } }));
  await page.route("**/api/pagos/enviar", async (route) => {
    enviado = route.request().postDataJSON();
    await route.fulfill({ json: { id: "t1", estado: "confirmed", link: "https://stellar.expert/explorer/testnet/tx/h1" } });
  });
  await page.goto(`/pagar/${CODIGO}`);
  await page.getByRole("button", { name: "Pagar $ 25,50" }).click();

  await expect(page.getByText("Pagaste $ 25,50")).toBeVisible();
  await expect(page.getByText("a Ana Rojas")).toBeVisible();
  expect(await passkey.firmas()).toBe(1);
  // Lo que llega al backend es la aserción de la passkey, no una clave.
  expect(enviado).toMatchObject({ id: "t1", asercion: { authenticatorData: expect.any(String), clientDataJSON: expect.any(String), signature: expect.any(String) } });
  const { asercion } = enviado as unknown as { asercion: { authenticatorData: string; clientDataJSON: string; signature: string } };
  expect(passkey.verificar(asercion)).toBe(true);
  expect(passkey.verificar({ ...asercion, clientDataJSON: Buffer.from("{}").toString("base64url") })).toBe(false);
  const datos = JSON.parse(Buffer.from(asercion.clientDataJSON, "base64url").toString());
  expect(datos).toMatchObject({ type: "webauthn.get", challenge: pedido.desafio });
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("pagado.png"), fullPage: true });
});

test("sin cuenta: un solo paso explica cómo abrirla y el registro vuelve al cobro", async ({ page }) => {
  await simular(page, cobro());
  await page.goto(`/pagar/${CODIGO}`);
  const sinCuenta = page.getByRole("region", { name: "¿No tienes cuenta?" });
  await expect(sinCuenta.getByText("Ábrela gratis con tu correo en un minuto. Al terminar vuelves aquí para pagar.")).toBeVisible();
  await sinCuenta.getByRole("link", { name: "Crear mi cuenta y pagar" }).click();
  await expect(page).toHaveURL(/\/registro\?volver=%2Fpagar%2FAbcdefgh23$/);
  await expect(page.getByText("Al terminar vuelves al cobro para pagarlo.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ya tengo cuenta" })).toHaveAttribute("href", "/ingresar?volver=%2Fpagar%2FAbcdefgh23");
});

test("el enlace de un cobro trae su vista previa para WhatsApp; uno que no existe, una general", async ({ request }) => {
  const whatsapp = { "user-agent": "WhatsApp/2.24.1 A" };
  const html = await (await request.get("/pagar/Vistapre23", { headers: whatsapp })).text();
  const cabeza = html.slice(0, html.indexOf("</head>"));
  expect(cabeza).toContain('<meta property="og:title" content="Ana Rojas te cobra $ 25,50"/>');
  expect(cabeza).toContain('<meta property="og:description" content="Almuerzo del viernes. Págalo con tu cuenta de PrimerPaso, sin costo."/>');
  expect(cabeza).toContain('<meta name="robots" content="noindex, nofollow"/>');

  const otro = await (await request.get("/pagar/Noexiste23", { headers: whatsapp })).text();
  expect(otro.slice(0, otro.indexOf("</head>"))).toContain('<meta property="og:title" content="Pagar un cobro"/>');
});
