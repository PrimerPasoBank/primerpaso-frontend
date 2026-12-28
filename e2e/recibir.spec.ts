// Recibir: QR con enlace a Enviar, monto opcional, descarga del QR, y el aviso
// que le llega a quien recibe con el nombre y la nota.
import { expect, test } from "@playwright/test";
import { bienvenidaVista, entrar, simularApi } from "./sesion";

test("muestra el QR y el @usuario; el monto viaja en el enlace y se descarga el QR", async ({ page, context }, info) => {
  await entrar(context);
  await simularApi(page, { "/api/notifications": { notificaciones: [] } });
  await page.goto("/app/recibir");
  await expect(page.getByText("@ana", { exact: true })).toBeVisible();
  const qr = page.getByRole("img", { name: "QR para enviarle a @ana" });
  await expect(qr).toBeVisible();

  await page.getByLabel(/Monto/).fill("12.5");
  await expect(page.getByLabel(/Monto/)).toHaveValue("12,5");
  // Con el monto escrito el QR cambia: la tarjeta no puede pasarse del ancho de la pantalla.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const descarga = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descargar QR" }).click();
  expect((await descarga).suggestedFilename()).toBe("primerpaso-ana-12,5.png");
  await page.screenshot({ path: info.outputPath("recibir.png"), fullPage: true });
});

test("sin sesión, el enlace del QR lleva a ingresar y guarda a dónde volver", async ({ page }) => {
  await page.goto("/app/enviar?a=ana&monto=10");
  await expect(page).toHaveURL(/\/ingresar\?volver=%2Fapp%2Fenviar%3Fa%3Dana%26monto%3D10$/);
});

test("quien recibe ve el aviso con el nombre, el monto y la nota", async ({ page, context }) => {
  await entrar(context);
  await bienvenidaVista(page);
  await simularApi(page, {
    "/api/cuenta/resumen": { activa: true, saldo: "100000000", movimientos: [], pendientes: { pedidos: [], identidad: null, sinPasskey: false } },
    "/api/notifications": {
      notificaciones: [
        { id: "n1", type: "transfer_received", payload: { de: "Luis Pérez", handle: "luis_p", stroops: "100000000", nota: "Pasaje" }, read_at: null, created_at: new Date().toISOString() },
      ],
    },
  });
  await page.goto("/app");
  await page.getByRole("button", { name: "Avisos: 1 sin leer" }).click();
  await expect(page.getByText("Luis Pérez te envió $ 10,00: “Pasaje”.")).toBeVisible();
});
