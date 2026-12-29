// Movimientos: filtros, búsqueda, detalle y exportación, con la API simulada.
// La API falsa filtra como la real (?filtro=, ?q=) para probar la pantalla
// de punta a punta sin backend.
import { expect, test, type Page } from "@playwright/test";
import { bienvenidaVista, entrar } from "./sesion";

const hoy = new Date();
const hace = (horas: number) => new Date(hoy.getTime() - horas * 3_600_000).toISOString();

const MOVIMIENTOS = [
  { id: "0000000000000000005-0000000001", tipo: "envio_recibido", titulo: "Luis Pérez", nota: "Almuerzo", stroops: "250000000", fecha: hace(1) },
  { id: "0000000000000000004-0000000001", tipo: "envio_enviado", titulo: "Ana Rojas", nota: "Pasaje", stroops: "-105000000", fecha: hace(2) },
  { id: "0000000000000000003-0000000001", tipo: "cuota_pagada", titulo: "Cuota pagada", nota: null, stroops: "-500000000", fecha: hace(30) },
  { id: "0000000000000000002-0000000001", tipo: "credito_recibido", titulo: "Crédito recibido", nota: null, stroops: "5000000000", fecha: hace(50) },
];
const CREDITO = new Set(["cuota_pagada", "credito_recibido", "garantia_bloqueada", "garantia_devuelta"]);

export const DETALLE = {
  ...MOVIMIENTOS[1],
  link: "https://stellar.expert/explorer/testnet/tx/abc123",
  codigo: "PP-1A2B3C4D",
  contraparte: { nombre: "Ana Rojas", handle: "ana" },
  envioId: null,
  hash: "abc123",
};

/** La API de movimientos simulada: filtra por ?filtro= y ?q= como la real. */
export async function simularMovimientos(page: Page, pedidos: string[] = []) {
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    const ruta = url.pathname;
    if (ruta === "/api/movimientos") {
      pedidos.push(url.search);
      const filtro = url.searchParams.get("filtro");
      const q = url.searchParams.get("q")?.toLowerCase();
      const lista = MOVIMIENTOS.filter((m) => {
        const n = BigInt(m.stroops);
        if (filtro === "entradas" && n < 0n) return false;
        if (filtro === "salidas" && n > 0n) return false;
        if (filtro === "credito" && !CREDITO.has(m.tipo)) return false;
        return !q || `${m.titulo} ${m.nota ?? ""}`.toLowerCase().includes(q);
      });
      return route.fulfill({ json: { movimientos: lista, hayMas: false } });
    }
    if (ruta === `/api/movimientos/${DETALLE.id}`) return route.fulfill({ json: { movimiento: DETALLE } });
    if (ruta === "/api/movimientos/resumen") {
      return route.fulfill({ json: { resumen: { mes: url.searchParams.get("mes") ?? "2026-12", entro: "5250000000", salio: "605000000", diferencia: "4645000000", cantidad: 4 } } });
    }
    if (ruta === "/api/movimientos/exportar") {
      return route.fulfill({
        body: "\uFEFF\"Fecha\";\"Movimiento\"\r\n",
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="primerpaso-movimientos-2026-12.csv"',
          "X-Filas": "4",
          // Como el backend real: la web está en otro origen y sin esto el
          // navegador oculta X-Filas (lib/seguridad/cliente-http.ts del backend).
          "Access-Control-Allow-Origin": "http://localhost:3200",
          "Access-Control-Allow-Credentials": "true",
          "Access-Control-Expose-Headers": "Content-Disposition, X-Filas, X-Recortado, Server-Timing",
        },
      });
    }
    return route.fulfill({ json: {} });
  });
}

async function abrir(page: Page, context: Parameters<typeof entrar>[0], pedidos?: string[]) {
  await entrar(context);
  await simularMovimientos(page, pedidos);
  await bienvenidaVista(page);
  await page.goto("/app/movimientos");
  await expect(page.getByRole("heading", { name: "Movimientos", level: 1 })).toBeVisible();
}

test("filtra por entradas, salidas y crédito y vuelve a todos", async ({ page, context }) => {
  await abrir(page, context);
  const lista = page.locator(".nb-card");
  await expect(lista.getByText("Luis Pérez")).toBeVisible();
  await expect(lista.getByText("Crédito recibido")).toBeVisible();

  const filtros = page.getByRole("group", { name: "Mostrar" });
  await filtros.getByRole("button", { name: "Salidas" }).click();
  await expect(filtros.getByRole("button", { name: "Salidas" })).toHaveAttribute("aria-pressed", "true");
  await expect(lista.getByText("Ana Rojas")).toBeVisible();
  await expect(lista.getByText("Luis Pérez")).toBeHidden();

  await filtros.getByRole("button", { name: "Crédito" }).click();
  await expect(lista.getByText("Crédito recibido")).toBeVisible();
  await expect(lista.getByText("Ana Rojas")).toBeHidden();

  await filtros.getByRole("button", { name: "Todos" }).click();
  await expect(lista.getByText("Luis Pérez")).toBeVisible();
});

test("busca por nombre o nota tras una pausa y dice qué no encontró", async ({ page, context }) => {
  const pedidos: string[] = [];
  await abrir(page, context, pedidos);
  const buscar = page.getByRole("searchbox", { name: "Buscar en tus movimientos" });
  await buscar.pressSequentially("pasaje", { delay: 30 });
  const lista = page.locator(".nb-card");
  await expect(lista.getByText("Ana Rojas")).toBeVisible();
  await expect(lista.getByText("Luis Pérez")).toBeHidden();
  // Una sola búsqueda por lo escrito, no una por tecla.
  expect(pedidos.filter((p) => p.includes("q=")).length).toBeLessThanOrEqual(2);

  await buscar.fill("zapatos");
  await expect(page.getByText("Nada coincide con “zapatos”")).toBeVisible();
  await expect(page.getByRole("link", { name: "Recibir dinero" })).toBeHidden();

  await buscar.press("Escape");
  await expect(buscar).toHaveValue("");
  await expect(lista.getByText("Luis Pérez")).toBeVisible();
});

test("abre el detalle en un panel, con código y comprobante, y vuelve a la fila", async ({ page, context }) => {
  await abrir(page, context);
  const fila = page.locator(`[data-movimiento="${DETALLE.id}"]`);
  await fila.click();
  const panel = page.getByRole("dialog", { name: "Ana Rojas" });
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`\\?ver=${DETALLE.id}$`));
  await expect(panel.getByText("PP-1A2B3C4D")).toBeVisible();
  await expect(panel.getByText("@ana")).toBeVisible();
  // El enlace a la red vive solo aquí, con su explicación.
  await expect(panel.getByText("registro público de Stellar", { exact: false })).toBeVisible();
  await expect(panel.getByRole("link", { name: /Ver en la red/ })).toHaveAttribute("href", DETALLE.link);
  await expect(page.locator(".nb-card").getByRole("link", { name: /Ver en la red|Ver comprobante/ })).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(page).toHaveURL(/\/app\/movimientos$/);
  await expect(fila).toBeFocused();
});

test("el enlace ?ver= abre el detalle al llegar y Cerrar vuelve a la lista", async ({ page, context }) => {
  await entrar(context);
  await simularMovimientos(page);
  await bienvenidaVista(page);
  await page.goto(`/app/movimientos?ver=${DETALLE.id}`);
  const panel = page.getByRole("dialog", { name: "Ana Rojas" });
  await expect(panel.getByText("PP-1A2B3C4D")).toBeVisible();
  await panel.getByRole("button", { name: "Cerrar" }).click();
  await expect(panel).toBeHidden();
  await expect(page.locator(".nb-card").getByText("Luis Pérez")).toBeVisible();
});

test("muestra el resumen del mes y descarga el mes en CSV", async ({ page, context }) => {
  const pedidos: string[] = [];
  page.on("request", (r) => r.url().includes("/api/movimientos/") && pedidos.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await abrir(page, context);
  const resumen = page.getByRole("region", { name: /de 20\d\d/ });
  await expect(resumen.getByText("+ $ 525,00")).toBeVisible();
  await expect(resumen.getByText("− $ 60,50")).toBeVisible();
  await expect(resumen.getByText("+ $ 464,50")).toBeVisible();

  const descarga = page.waitForEvent("download");
  await resumen.getByRole("button", { name: "Descargar el mes en CSV" }).click();
  expect((await descarga).suggestedFilename()).toBe("primerpaso-movimientos-2026-12.csv");
  await expect(resumen.getByText(/Descargaste 4 movimientos/)).toBeVisible();

  // Con la flecha se pide el mes anterior, y no se puede pasar del actual.
  await expect(resumen.getByRole("button", { name: "Mes siguiente" })).toBeDisabled();
  await resumen.getByRole("button", { name: "Mes anterior" }).click();
  await expect.poll(() => pedidos.filter((p) => p.startsWith("/api/movimientos/resumen")).length).toBeGreaterThanOrEqual(2);
  await expect(resumen.getByRole("button", { name: "Mes siguiente" })).toBeEnabled();
});

test("al llegar al final carga la página siguiente sola y lo anuncia", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  const fila = (n: number) => ({ id: `${String(n).padStart(19, "0")}-0000000001`, tipo: "externo_recibido", titulo: `Pago ${n}`, nota: null, stroops: "10000000", fecha: hace(n) });
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/movimientos") return route.fulfill({ json: {} });
    const antes = url.searchParams.get("antesDe");
    const ns = antes ? [5, 4, 3, 2, 1] : Array.from({ length: 20 }, (_, i) => 25 - i);
    return route.fulfill({ json: { movimientos: ns.map(fila), hayMas: !antes } });
  });
  await page.goto("/app/movimientos");
  const lista = page.locator(".nb-card");
  await expect(lista.getByText("Pago 25", { exact: true })).toBeVisible();
  await expect(lista.locator("[data-movimiento]")).toHaveCount(20);
  await lista.getByText("Pago 6", { exact: true }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 2000);
  await expect(lista.locator("[data-movimiento]")).toHaveCount(25);
  await expect(page.getByText("Se cargaron 5 movimientos más")).toBeAttached();
  await expect(page.getByRole("button", { name: "Ver más" })).toBeHidden();
});

test("un movimiento que llega en vivo aparece arriba resaltado unos segundos", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  const nuevo = { id: "0000000000000000009-0000000001", tipo: "envio_recibido", titulo: "María Quispe", nota: "Fotocopias", stroops: "30000000", fecha: hace(0) };
  let llego = false;
  await page.route("**/api/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname !== "/api/movimientos") return route.fulfill({ json: {} });
    return route.fulfill({ json: { movimientos: llego ? [nuevo, ...MOVIMIENTOS] : MOVIMIENTOS, hayMas: false } });
  });
  await page.goto("/app/movimientos");
  const lista = page.locator(".nb-card");
  await expect(lista.getByText("Luis Pérez")).toBeVisible();

  llego = true;
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  const fila = lista.locator("li", { has: page.getByText("María Quispe") });
  await expect(fila).toHaveClass(/nb-recien/);
  await expect(lista.locator("[data-movimiento]").first()).toHaveAttribute("data-movimiento", nuevo.id);
  await expect(fila).not.toHaveClass(/nb-recien/, { timeout: 8000 });
});

test("con el teclado: flechas recorren la lista y Enter abre el detalle", async ({ page, context }, info) => {
  test.skip(info.project.name !== "escritorio", "teclado físico solo en escritorio");
  await abrir(page, context);
  const filas = page.locator(".nb-card [data-movimiento]");
  await filas.first().focus();
  await page.keyboard.press("ArrowDown");
  await expect(filas.nth(1)).toBeFocused();
  await page.keyboard.press("End");
  await expect(filas.last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(filas.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Ana Rojas" })).toBeVisible();
});
