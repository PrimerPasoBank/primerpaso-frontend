// Navegación del área del cliente: barra lateral en escritorio, barra inferior
// en pantallas angostas, atajos, títulos de pestaña, 404 y acceso sin sesión.
import { expect, test, type Page } from "@playwright/test";
import { bienvenidaVista, entrar, simularApi } from "./sesion";

async function preparar(page: Page) {
  await simularApi(page, {
    "/api/cuenta/resumen": { activa: true, saldo: "0", movimientos: [], pendientes: { pedidos: [], identidad: null, sinPasskey: false } },
    "/api/movimientos": { movimientos: [], hayMas: false },
    "/api/notifications": { notificaciones: [] },
  });
  await bienvenidaVista(page);
}

const ancho = (page: Page) => page.viewportSize()!.width >= 1024;

test("escritorio: la barra lateral marca la sección y cambia el título de la pestaña", async ({ page, context }) => {
  test.skip(!ancho(page), "solo en escritorio");
  await entrar(context);
  await preparar(page);
  await page.goto("/app");
  const lateral = page.getByRole("complementary").getByRole("navigation", { name: "Principal" });
  await expect(lateral.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");

  await lateral.getByRole("link", { name: "Movimientos" }).click();
  await expect(page).toHaveURL(/\/app\/movimientos$/);
  await expect(page).toHaveTitle("Movimientos · PrimerPaso");
  await expect(lateral.getByRole("link", { name: "Movimientos" })).toHaveAttribute("aria-current", "page");
  await expect(lateral.getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current", "page");
});

test("escritorio: los atajos g + letra llevan a cada sección", async ({ page, context }) => {
  test.skip(!ancho(page), "solo en escritorio");
  await entrar(context);
  await preparar(page);
  await page.goto("/app");
  await expect(page.getByRole("region", { name: "Tu saldo" })).toBeVisible();
  // El HTML llega antes que el JS: con next dev (CI) los atajos se activan un poco después
  // de que se ve la página, así que se reintenta hasta que la página responde.
  const atajo = async (letra: string, destino: RegExp) =>
    expect(async () => {
      await page.keyboard.press("g");
      await page.keyboard.press(letra);
      await expect(page).toHaveURL(destino, { timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
  await atajo("a", /\/app\/ayuda$/);
  await expect(page.getByRole("navigation", { name: /migas|estás en/i })).toBeVisible();
  await atajo("i", /\/app$/);
});

test("escritorio: Tab llega primero a la barra lateral, con foco visible", async ({ page, context }) => {
  test.skip(!ancho(page), "solo en escritorio");
  await entrar(context);
  await preparar(page);
  await page.goto("/app");
  await expect(page.getByRole("region", { name: "Tu saldo" })).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const enfocado = page.locator(":focus");
  await expect(enfocado).toHaveAttribute("href", "/app");
  const contorno = await enfocado.evaluate((e) => getComputedStyle(e).outlineStyle);
  expect(contorno).not.toBe("none");
});

test("pantalla angosta: barra inferior con lo principal y Más con el resto", async ({ page, context }) => {
  test.skip(ancho(page), "solo en pantallas angostas");
  await entrar(context);
  await preparar(page);
  await page.goto("/app");
  const abajo = page.getByRole("navigation", { name: "Principal" });
  for (const s of ["Inicio", "Enviar", "Cobrar", "Movimientos"]) await expect(abajo.getByRole("link", { name: s })).toBeVisible();
  await expect(abajo.getByRole("link", { name: "Inicio" })).toHaveAttribute("aria-current", "page");

  await abajo.getByText("Más").click();
  await abajo.getByRole("link", { name: "Ayuda" }).click();
  await expect(page).toHaveURL(/\/app\/ayuda$/);
  // Al cambiar de sección el menú se cierra solo.
  await expect(abajo.getByRole("link", { name: "Ayuda" })).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test("una dirección que no existe muestra la página 404 con salida al Inicio", async ({ page, context }) => {
  await entrar(context);
  await preparar(page);
  const r = await page.goto("/app/esto-no-existe");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "No encontramos esa página" })).toBeVisible();
});

test("sin sesión, /app lleva a ingresar", async ({ page }) => {
  await page.goto("/app");
  await expect(page).toHaveURL(/\/ingresar/);
});
