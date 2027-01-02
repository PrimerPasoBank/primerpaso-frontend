// Inicio del cliente con una sesión de prueba (e2e/sesion.ts) y el backend simulado.
import { expect, test, type Page } from "@playwright/test";
import { bienvenidaVista, entrar, simularApi } from "./sesion";

const ahora = () => new Date().toISOString();
const RESUMEN = {
  activa: true,
  saldo: "255000000",
  movimientos: [
    { id: "m1", titulo: "De Luis Pérez", nota: "Almuerzo", stroops: "100000000", fecha: ahora() },
    { id: "m2", titulo: "A Carla Mendoza", nota: null, stroops: "-50000000", fecha: ahora() },
  ],
  proximaCuota: null,
  pendientes: {
    pedidos: [
      {
        codigo: "Pedido0001",
        concepto: "Pasaje",
        stroops: "30000000",
        estado: "abierto",
        vence: new Date(Date.now() + 86_400_000).toISOString(),
        creado: ahora(),
        de: { nombre: "Mamá", handle: "mama" },
        para: { nombre: "Ana Rojas", handle: "ana" },
      },
    ],
    identidad: null,
    sinPasskey: true,
  },
};
const COTIZACION = { cotizacion: { bobPorUsd: "6.9600", fuente: "Tipo de cambio oficial del Banco Central de Bolivia", actualizada: null } };

async function abrir(page: Page, resumen: object = RESUMEN) {
  await simularApi(page, { "/api/cuenta/resumen": resumen, "/api/cotizacion": COTIZACION, "/api/notifications": { notificaciones: [] } });
  await page.goto("/app");
}

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

test("muestra saldo en dólares y bolivianos, accesos, pendientes y movimientos de hoy", async ({ page, context }, info) => {
  await entrar(context);
  await bienvenidaVista(page);
  await abrir(page);

  await expect(page).toHaveTitle("Inicio · PrimerPaso");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Ana");
  await expect(page.getByText("@ana", { exact: true })).toBeVisible();

  const saldo = page.getByRole("region", { name: "Tu saldo" });
  await expect(saldo).toContainText("$ 25,50");
  await expect(saldo).toContainText("≈ Bs 177,48");
  for (const a of ["Enviar", "Recibir", "Cobrar", "Pedir"]) {
    await expect(page.getByRole("navigation", { name: "Accesos rápidos" }).getByRole("link", { name: a })).toBeVisible();
  }

  await expect(page.getByText("Te pidieron dinero")).toBeVisible();
  await expect(page.getByText("Protege tu cuenta con una passkey")).toBeVisible();

  const movimientos = page.getByRole("region", { name: "Movimientos" });
  await expect(movimientos.getByRole("heading", { name: "Hoy" })).toBeVisible();
  await expect(movimientos).toContainText("De Luis Pérez");
  await expect(movimientos.getByRole("link", { name: "Ver todos" })).toHaveAttribute("href", "/app/movimientos");

  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("inicio.png"), fullPage: true });
});

test("el ojo oculta el saldo y los bolivianos, y se recuerda al volver", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  await abrir(page);
  const saldo = page.getByRole("region", { name: "Tu saldo" });
  await expect(saldo).toContainText("$ 25,50");

  await page.getByRole("button", { name: "Ocultar saldo" }).click();
  await expect(saldo).toContainText("Saldo oculto");
  await expect(saldo).not.toContainText("25,50");
  await expect(saldo).not.toContainText("Bs 177");

  await page.reload();
  await expect(page.getByRole("button", { name: "Mostrar saldo" })).toHaveAttribute("aria-pressed", "true");
  await expect(saldo).not.toContainText("25,50");
});

test("el recorrido de bienvenida tiene 3 pasos y no vuelve después de terminarlo", async ({ page, context }) => {
  await entrar(context);
  await abrir(page);
  const recorrido = page.getByRole("region", { name: "Tu saldo, siempre a la vista" });
  await expect(recorrido).toContainText("Paso 1 de 3");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("heading", { name: "Enviar, recibir y cobrar" })).toBeFocused();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Paso 3 de 3")).toBeVisible();
  await page.getByRole("button", { name: "Listo" }).click();
  await expect(page.getByText("Paso 3 de 3")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("region", { name: "Tu saldo" })).toContainText("$ 25,50");
  await expect(page.getByText(/Paso \d de 3/)).toHaveCount(0);
});

test("Escape salta el recorrido", async ({ page, context }) => {
  await entrar(context);
  await abrir(page);
  await page.getByRole("button", { name: "Siguiente" }).focus();
  await page.keyboard.press("Escape");
  await expect(page.getByText(/Paso \d de 3/)).toHaveCount(0);
});

test("cuenta congelada: avisa qué puede hacer sin mostrar el motivo interno", async ({ page, context }) => {
  await entrar(context, { congelada: true });
  await bienvenidaVista(page);
  await abrir(page);
  await expect(page.getByText("Tu cuenta está en revisión")).toBeVisible();
  await expect(page.getByText("Tu dinero sigue en tu cuenta.", { exact: false })).toBeVisible();
});

test("sin cuenta activa y sin pendientes: pide activarla y no muestra tareas", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  await abrir(page, { ...RESUMEN, activa: false, movimientos: [], pendientes: { pedidos: [], identidad: null, sinPasskey: false } });
  await expect(page.getByText("Falta activar tu cuenta")).toBeVisible();
  await expect(page.getByText("Te pidieron dinero")).toHaveCount(0);
  await expect(page.getByText("Protege tu cuenta con una passkey")).toHaveCount(0);
});

test("una invitación a una familia se acepta desde el Inicio", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  let aceptada = "";
  const invitacion = { familiaId: "f1", nombre: "Familia Rojas", invitadoPor: { nombre: "Mamá", handle: "mama" }, creada: ahora() };
  await abrir(page, { ...RESUMEN, pendientes: { ...RESUMEN.pendientes, pedidos: [], invitaciones: [invitacion] } });
  // La última ruta registrada tiene prioridad sobre la de simularApi.
  await page.route("**/api/familia/invitaciones/*/aceptar", (route) => {
    aceptada = new URL(route.request().url()).pathname;
    return route.fulfill({ json: { familia: null, invitaciones: [] } });
  });
  const tarjeta = page.getByRole("region", { name: "Te invitaron a una familia" });
  await expect(tarjeta.getByText("Familia Rojas")).toBeVisible();
  await expect(tarjeta.getByText("Te invitó Mamá")).toBeVisible();
  await tarjeta.getByRole("button", { name: "Unirme a Familia Rojas" }).click();
  await expect.poll(() => aceptada).toBe("/api/familia/invitaciones/f1/aceptar");
});

test("la próxima cuota se ve también en bolivianos", async ({ page }) => {
  await entrar(page.context());
  await bienvenidaVista(page);
  const proximaCuota = { prestamoId: "loan-7", numero: 2, total: 6, vence: new Date(Date.now() + 5 * 86_400_000).toISOString(), monto: 51.25, atrasada: false, dias: 5 };
  await abrir(page, { ...RESUMEN, proximaCuota });
  const cuota = page.getByRole("region", { name: "Próxima cuota" });
  await expect(cuota).toContainText("≈ Bs 356,70");
});
