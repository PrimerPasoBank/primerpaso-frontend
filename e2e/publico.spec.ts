import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/settings", (route) => route.fulfill({ json: { settings: {
    max_ltv_bps: 8000, rate_bps: 800, origination_fee_bps: 100, late_fee_bps: 200,
    min_amount_usd: 100, max_amount_usd: 3000, max_installments: 12,
  } } }));
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: null } }));
});

test("landing y simulador sin desbordamiento horizontal", async ({ page }, info) => {
  const errores: string[] = [];
  page.on("pageerror", (error) => errores.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("primer crédito");
  await page.getByRole("link", { name: "Calcular mi préstamo" }).click();
  await expect(page.locator("#simulador")).toBeInViewport();
  await expect(page.locator("#sim-monto")).toHaveValue("1000");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(errores).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath("landing.png"), fullPage: true });
});

test("la portada enlaza a los servicios de la cuenta y valida el historial público", async ({ page }) => {
  await page.goto("/");
  const cuenta = page.locator("#cuenta");
  await expect(cuenta.getByRole("link", { name: "Enviar", exact: true })).toHaveAttribute(
    "href", "/ingresar?volver=%2Fapp%2Fenviar",
  );
  await expect(cuenta.getByRole("link", { name: "Ir a Familia" })).toHaveAttribute(
    "href", "/ingresar?volver=%2Fapp%2Ffamilia",
  );

  const direccion = cuenta.getByLabel("Dirección pública de la cuenta");
  await direccion.fill("invalida");
  await cuenta.getByRole("button", { name: "Verificar", exact: true }).click();
  await expect(cuenta.getByRole("alert")).toContainText("56 caracteres");

  const cuentaStellar = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
  await direccion.fill(cuentaStellar.toLowerCase());
  await cuenta.getByRole("button", { name: "Verificar", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/verificar/${cuentaStellar}$`));
  await expect(page.getByRole("heading", { name: "Verificador de historial crediticio" })).toBeVisible();
});

test("ingreso muestra un error comprensible y permite volver a intentar", async ({ page }, info) => {
  await page.route("**/api/auth/login", (route) => route.fulfill({ status: 503, json: { error: "No se pudo conectar. Intenta de nuevo." } }));
  await page.goto("/ingresar");
  // Esperar una interacción de React evita escribir antes de la hidratación.
  await expect(page.getByRole("button", { name: "Continuar con Google" })).toBeVisible();
  await page.getByRole("button", { name: "Entrar sin contraseña, con un código a mi correo" }).click();
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Entrar con mi contraseña", exact: true }).click();
  await page.getByLabel("Correo", { exact: true }).fill("prueba@example.test");
  await page.getByLabel("Contraseña", { exact: true }).fill("SoloPrueba2026!");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page.getByText("No se pudo conectar. Intenta de nuevo.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ingresar", exact: true })).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: info.outputPath("ingreso.png"), fullPage: true });
});

test("registro con correo y código, y protección de rutas privadas", async ({ page }, info) => {
  let verificado = false;
  await page.route("**/api/auth/register", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/api/auth/verify-email", (route) => {
    expect(route.request().postDataJSON()).toEqual({ email: "ana@example.test", code: "123456" });
    verificado = true;
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ json: { user: verificado ? { fullName: "Ana Rojas", pasoPendiente: "usuario" } : null } }),
  );
  await page.goto("/registro");
  await expect(page.getByRole("heading", { name: "Abre tu cuenta" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: info.outputPath("registro.png"), fullPage: true });
  await page.getByLabel("Nombre completo", { exact: true }).fill("Ana Rojas");
  await page.getByLabel("Correo", { exact: true }).fill("ana@example.test");
  await page.getByLabel("Contraseña", { exact: true }).fill("SoloPrueba2026!");
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await page.getByLabel("Código", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Confirmar código", exact: true }).click();
  await expect(page.getByLabel("Tu usuario", { exact: true })).toHaveValue("ana_rojas");
  await page.unroute("**/api/auth/me");
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: null } }));
  for (const ruta of ["/panel", "/app", "/app/enviar", "/app/perfil"]) {
    await page.goto(ruta);
    await expect(page, ruta).toHaveURL(/\/ingresar/);
  }
  // Que la API rechace pedidos sin sesión lo prueba el backend (primerpaso-backend).
});

test("elegir usuario: sugiere uno, explica el error y continúa", async ({ page }, info) => {
  await page.route("**/api/auth/me", (route) => route.fulfill({ json: { user: { fullName: "Ana Rojas", pasoPendiente: "usuario" } } }));
  let enUso = true;
  await page.route("**/api/cuenta/usuario", async (route) => {
    expect(route.request().postDataJSON().handle).toBe("ana_21");
    if (enUso) return route.fulfill({ status: 409, json: { error: "Ese usuario ya está en uso. Prueba con otro" } });
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/registro");
  const campo = page.getByLabel("Tu usuario", { exact: true });
  await expect(campo).toHaveValue("ana_rojas");
  await campo.fill("soporte");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByText("Ese usuario está reservado. Elige otro")).toBeVisible();
  await campo.fill("@Ana_21");
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByText("Ese usuario ya está en uso. Prueba con otro")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: info.outputPath("usuario.png"), fullPage: true });
  enUso = false;
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Crea tu passkey" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Crear mi passkey", exact: true })).toBeEnabled();
});

test("cabeceras de seguridad: ninguna página se puede incrustar en otra", async ({ request }) => {
  for (const ruta of ["/", "/ingresar"]) {
    const r = await request.get(ruta, { maxRedirects: 0 });
    const h = r.headers();
    expect(h["x-frame-options"], ruta).toBe("DENY");
    expect(h["content-security-policy"], ruta).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"], ruta).toBe("nosniff");
    expect(h["x-powered-by"], ruta).toBeUndefined();
  }
});

test("portada en el celular: el menú abre, lleva a la sección y se cierra", async ({ page }) => {
  test.skip(page.viewportSize()!.width >= 768, "solo en pantallas angostas");
  await page.goto("/");
  const boton = page.getByRole("button", { name: "Menú", exact: true });
  await boton.click();
  const menu = page.getByRole("navigation", { name: "Menú de la portada" });
  await menu.getByRole("link", { name: /Simulador/ }).click();
  await expect(page).toHaveURL(/#simulador$/);
  await expect(menu).toBeHidden();
  await boton.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("el simulador muestra la primera cuota en dólares y, con cotización, en bolivianos", async ({ page }) => {
  await page.route("**/api/cotizacion", (r) =>
    r.fulfill({ json: { cotizacion: { bobPorUsd: "6.96", fuente: "Banco Central de Bolivia", actualizada: "2027-01-01T12:00:00Z" } } }),
  );
  await page.goto("/#simulador");
  const cuota = page.getByTestId("primera-cuota");
  // $1.000 en 10 cuotas al 8%: 100 de capital + 6,67 de interés el primer mes.
  await expect(cuota).toContainText("$ 106,67");
  await expect(cuota).toContainText("≈ Bs 742,42");
  await page.locator("#sim-monto").fill("2000");
  await expect(cuota).toContainText("$ 213,33");
});

test("sin cotización el simulador igual muestra la cuota en dólares", async ({ page }) => {
  await page.route("**/api/cotizacion", (r) => r.fulfill({ status: 503, json: { error: "No disponible" } }));
  await page.goto("/#simulador");
  const cuota = page.getByTestId("primera-cuota");
  await expect(cuota).toContainText("$ 106,67");
  await expect(cuota).not.toContainText("Bs");
});
