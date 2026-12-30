// Enviar en 3 pasos con el backend simulado. En la mayoría de las pruebas
// /api/pagos/preparar responde como un envío ya confirmado (el mismo camino que
// un reintento con la misma clave); la última firma de verdad con una passkey
// virtual (e2e/passkey.ts).
import { writeFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { bienvenidaVista, entrar, simularApi } from "./sesion";
import { conPasskey } from "./passkey";

const ID = "1a2b3c4d-0000-4000-8000-000000000001";
const LUIS = { handle: "luis_p", nombre: "Luis Pérez" };
const CARLA = { handle: "carla", nombre: "Carla Mendoza" };

async function preparar(page: Page) {
  await simularApi(page, {
    "/api/cuenta/resumen": { activa: true, saldo: "255000000", movimientos: [], pendientes: { pedidos: [], identidad: null, sinPasskey: false } },
    "/api/pagos/recientes": { personas: [{ ...LUIS, ultimo: "2026-12-20T00:00:00Z" }] },
    "/api/notifications": { notificaciones: [] },
  });
  const pedidos: Record<string, unknown>[] = [];
  await page.route("**/api/pagos/preparar", async (route) => {
    pedidos.push(route.request().postDataJSON());
    await route.fulfill({ json: { id: ID, estado: "confirmed", hash: "abc", link: "https://ejemplo.test/tx/abc", passkey: null } });
  });
  await page.route(`**/api/pagos/${ID}/recibo`, (route) =>
    route.fulfill({
      json: {
        recibo: {
          id: ID,
          codigo: "PP-1A2B3C4D",
          rol: "enviado",
          estado: "confirmed",
          stroops: "100000000",
          costoStroops: "0",
          nota: "Almuerzo",
          fecha: new Date().toISOString(),
          de: { nombre: "Ana Rojas", handle: "ana" },
          para: LUIS,
          link: "https://ejemplo.test/tx/abc",
        },
      },
    }),
  );
  await page.route("**/api/usuarios/buscar?prefijo=*", (route) => {
    const p = new URL(route.request().url()).searchParams.get("prefijo") ?? "";
    route.fulfill({ json: { sugerencias: "carla".startsWith(p) ? [CARLA] : [] } });
  });
  await bienvenidaVista(page);
  return pedidos;
}

test("enviar a un contacto reciente con monto rápido y nota sugerida", async ({ page, context }, info) => {
  await entrar(context);
  const pedidos = await preparar(page);
  await page.goto("/app/enviar");
  await expect(page.getByText("Paso 1 de 3")).toBeVisible();

  await page.getByRole("region", { name: "Recientes" }).getByRole("button", { name: /Luis Pérez/ }).click();
  await expect(page.getByText("Paso 2 de 3")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled();
  await page.getByRole("group", { name: "Montos rápidos" }).getByRole("button", { name: "$ 10" }).click();
  await page.getByRole("group", { name: "Notas sugeridas" }).getByRole("button", { name: "Almuerzo" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();

  await expect(page.getByText("Paso 3 de 3")).toBeVisible();
  await expect(page.getByText("Luis Pérez")).toBeVisible();
  await page.screenshot({ path: info.outputPath("revisar.png"), fullPage: true });
  await page.getByRole("button", { name: "Enviar $ 10,00" }).click();

  await expect(page.getByRole("heading", { name: "Enviaste $ 10,00" })).toBeVisible();
  await expect(page.getByText("PP-1A2B3C4D")).toBeVisible();
  expect(pedidos).toHaveLength(1);
  expect(pedidos[0]).toMatchObject({ handle: "luis_p", monto: "10", nota: "Almuerzo" });
  expect(String(pedidos[0].clave)).toMatch(/^[0-9a-f-]{36}$/);
  await page.screenshot({ path: info.outputPath("recibo.png"), fullPage: true });

  // Enviar de nuevo: misma persona, monto en blanco.
  await page.getByRole("button", { name: "Enviar de nuevo a Luis" }).click();
  await expect(page.getByText("Paso 2 de 3")).toBeVisible();
  await expect(page.getByLabel("¿Cuánto le envías?")).toHaveValue("");
});

test("compartir el recibo manda una imagen con el texto; sin archivos, solo el texto", async ({ page, context }, info) => {
  // Un teléfono que comparte archivos: se guarda lo que la página le pasa a navigator.share.
  await page.addInitScript(() => {
    const w = window as unknown as { compartido: unknown[]; sinArchivos?: boolean };
    w.compartido = [];
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => !w.sinArchivos });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (d: ShareData) => {
        const f = d.files?.[0];
        const png = f ? await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(f); }) : null;
        w.compartido.push({ title: d.title, text: d.text, archivo: f ? { name: f.name, type: f.type, size: f.size } : null, png });
      },
    });
  });
  await entrar(context);
  await preparar(page);
  await page.goto("/app/enviar");
  await page.getByRole("region", { name: "Recientes" }).getByRole("button", { name: /Luis Pérez/ }).click();
  await page.getByRole("group", { name: "Montos rápidos" }).getByRole("button", { name: "$ 10" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Enviar $ 10,00" }).click();

  await page.getByRole("button", { name: "Compartir recibo" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { compartido: unknown[] }).compartido.length)).toBe(1);
  type Compartido = { title: string; text: string; archivo: { name: string; type: string; size: number } | null; png: string | null };
  const [conImagen] = await page.evaluate(() => (window as unknown as { compartido: Compartido[] }).compartido);
  expect(conImagen.title).toBe("Recibo PP-1A2B3C4D");
  expect(conImagen.text).toContain("Envié $ 10,00 a Luis Pérez con PrimerPaso.");
  expect(conImagen.archivo).toMatchObject({ name: "recibo-PP-1A2B3C4D.png", type: "image/png" });
  expect(conImagen.archivo!.size).toBeGreaterThan(10_000);
  await writeFile(info.outputPath("recibo-compartido.png"), Buffer.from(conImagen.png!.split(",")[1], "base64"));

  await page.evaluate(() => ((window as unknown as { sinArchivos: boolean }).sinArchivos = true));
  await page.getByRole("button", { name: "Compartir recibo" }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { compartido: unknown[] }).compartido.length)).toBe(2);
  const soloTexto = (await page.evaluate(() => (window as unknown as { compartido: Compartido[] }).compartido))[1];
  expect(soloTexto.archivo).toBeNull();
  expect(soloTexto.text).toContain("Código: PP-1A2B3C4D");
});

test("enviar a alguien nuevo buscando su @usuario, con el saldo revisado en vivo", async ({ page, context }) => {
  await entrar(context);
  const pedidos = await preparar(page);
  await page.goto("/app/enviar");
  await page.getByLabel("¿A quién le envías?").fill("ca");
  await page.getByRole("region", { name: "Sugerencias" }).getByRole("button", { name: /Carla Mendoza/ }).click();

  const monto = page.getByLabel("¿Cuánto le envías?");
  await monto.fill("30");
  await expect(page.getByText("Tienes $ 25,50. Escribe un monto menor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continuar" })).toBeDisabled();
  await monto.fill("20.555");
  await expect(monto).toHaveValue("20,55");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Enviar $ 20,55" }).click();
  await expect(page.getByRole("heading", { name: "Enviaste $ 20,55" })).toBeVisible();
  expect(pedidos[0]).toMatchObject({ handle: "carla", monto: "20,55" });
});

test("desde el enlace de un QR llega con la persona y el monto elegidos", async ({ page, context }) => {
  await entrar(context);
  await preparar(page);
  await page.route("**/api/usuarios/buscar?handle=carla", (route) => route.fulfill({ json: { usuario: { ...CARLA, esTuyo: false } } }));
  await page.goto("/app/enviar?a=carla&monto=5");
  await expect(page.getByText("Paso 2 de 3")).toBeVisible();
  await expect(page.getByText("Carla Mendoza")).toBeVisible();
  await expect(page.getByLabel("¿Cuánto le envías?")).toHaveValue("5");
});

test("enviar firmando con la passkey: la firma llega al backend y se ve el recibo", async ({ page, context }) => {
  await entrar(context);
  const passkey = await conPasskey(page);
  await preparar(page);
  const pedido = passkey.pedido();
  // Esta ruta se registra después: responde en lugar de la de preparar().
  await page.route("**/api/pagos/preparar", (route) => route.fulfill({ json: { id: ID, estado: "pending", passkey: pedido } }));
  let asercion: { authenticatorData: string; clientDataJSON: string; signature: string } | null = null;
  await page.route("**/api/pagos/enviar", async (route) => {
    asercion = route.request().postDataJSON().asercion;
    await route.fulfill({ json: { id: ID, estado: "confirmed", hash: "abc", link: "https://ejemplo.test/tx/abc" } });
  });
  await page.route("**/api/usuarios/buscar?handle=luis_p", (route) => route.fulfill({ json: { usuario: { ...LUIS, esTuyo: false } } }));
  await page.goto("/app/enviar?a=luis_p&monto=10");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Enviar $ 10,00" }).click();

  await expect(page.getByRole("heading", { name: "Enviaste $ 10,00" })).toBeVisible();
  expect(await passkey.firmas()).toBe(1);
  expect(asercion).not.toBeNull();
  expect(passkey.verificar(asercion!)).toBe(true);
});
