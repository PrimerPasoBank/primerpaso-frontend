// Familia con una sesión de prueba (e2e/sesion.ts) y un backend simulado en
// memoria: cada prueba arranca con su propia familia y lo que hace la pantalla
// la cambia, como haría la API de verdad (docs/api-familia.md del backend).
import { expect, test, type Page, type Route } from "@playwright/test";
import { bienvenidaVista, entrar } from "./sesion";

type Miembro = {
  id: string;
  nombre: string;
  handle: string | null;
  rol: "dueno" | "miembro";
  estado: "activo" | "invitado";
  desde: string;
  yo: boolean;
  limite?: string | null;
  usado?: string | null;
};

const PLAN = { nombre: "Familia", precioCentavos: 299, enPiloto: true, cobroMensual: 0 };
const yo = (extra: Partial<Miembro> = {}): Miembro => ({
  id: "p-ana",
  nombre: "Ana Rojas",
  handle: "ana",
  rol: "dueno",
  estado: "activo",
  desde: "2026-11-01",
  yo: true,
  limite: null,
  usado: null,
  ...extra,
});
const carlos = (extra: Partial<Miembro> = {}): Miembro => ({
  id: "p-carlos",
  nombre: "Carlos Rojas",
  handle: "carlos",
  rol: "miembro",
  estado: "activo",
  desde: "2026-11-02",
  yo: false,
  limite: null,
  usado: null,
  ...extra,
});

type Estado = {
  invitaciones?: unknown[];
  miembros: Miembro[] | null;
  sugerido: string | null;
  pedidos: { recibidos: unknown[]; enviados: unknown[] };
  rechazos: { codigo: string; motivo?: string }[];
};
const nuevo = (extra: Partial<Estado> = {}): Estado => ({ miembros: [yo(), carlos()], sugerido: null, pedidos: { recibidos: [], enviados: [] }, rechazos: [], ...extra });
const pedido = (extra = {}) => ({
  codigo: "Pedido0001",
  concepto: "Pasaje",
  stroops: "300000000",
  estado: "abierto",
  vence: new Date(Date.now() + 86_400_000).toISOString(),
  creado: new Date().toISOString(),
  de: { nombre: "Carlos Rojas", handle: "carlos" },
  para: { nombre: "Ana Rojas", handle: "ana" },
  motivo: null,
  ...extra,
});

/** Backend en memoria para /api/familia*; lo demás responde vacío. */
async function simularFamilia(page: Page, estado: Estado) {
  const vista = () => {
    if (!estado.miembros) return { familia: null, invitaciones: estado.invitaciones ?? [], sugerido: estado.sugerido };
    const soyDueno = estado.miembros.some((m) => m.yo && m.rol === "dueno");
    return {
      familia: { id: "f1", nombre: "Familia Rojas", creada: "2026-11-01", soyDueno, maximo: 5, miembros: estado.miembros, plan: PLAN },
      invitaciones: [],
    };
  };
  const responder = (route: Route, cuerpo: unknown) => route.fulfill({ json: cuerpo });
  await page.route("**/api/**", (route) => {
    const req = route.request();
    const ruta = new URL(req.url()).pathname;
    const datos = req.postDataJSON?.() ?? null;
    if (ruta === "/api/familia" && req.method() === "POST") {
      estado.miembros = [yo()];
      return responder(route, { ...vista(), nombre: datos?.nombre });
    }
    if (ruta === "/api/familia") return responder(route, vista());
    if (ruta === "/api/familia/pedidos" && req.method() === "POST") {
      const hecho = pedido({ concepto: datos.concepto, stroops: String(Math.round(Number(String(datos.monto).replace(",", ".")) * 1e7)), de: { nombre: "Ana Rojas", handle: "ana" }, para: { nombre: "Carlos Rojas", handle: datos.handle } });
      estado.pedidos.enviados = [hecho, ...estado.pedidos.enviados];
      return responder(route, { pedido: hecho });
    }
    if (ruta === "/api/familia/pedidos") return responder(route, estado.pedidos);
    if (ruta === "/api/familia/resumen") {
      const mes = new URL(req.url()).searchParams.get("mes");
      return responder(route, { resumen: { mes, envios: 3, movido: "160000000", pedidos: 3, pagados: 1, rechazados: 1 } });
    }
    const miembro = ruta.match(/^\/api\/familia\/miembros\/([\w-]+)$/);
    if (miembro && req.method() === "DELETE" && estado.miembros) {
      estado.miembros = estado.miembros.filter((m) => m.id !== miembro[1]);
      return responder(route, vista());
    }
    if (miembro && req.method() === "PUT" && estado.miembros) {
      const stroops = datos.limite === null ? null : String(Math.round(Number(String(datos.limite).replace(",", ".")) * 1e7));
      estado.miembros = estado.miembros.map((m) => (m.id === miembro[1] ? { ...m, limite: stroops, usado: stroops ? (m.usado ?? "0") : null } : m));
      return responder(route, vista());
    }
    if (ruta === "/api/familia/administracion" && estado.miembros) {
      estado.miembros = estado.miembros.map((m) => ({ ...m, rol: m.id === datos.perfilId ? "dueno" : "miembro" }));
      return responder(route, vista());
    }
    const rechazo = ruta.match(/^\/api\/familia\/pedidos\/(\w+)\/rechazar$/);
    if (rechazo) {
      estado.rechazos.push({ codigo: rechazo[1], motivo: datos?.motivo });
      estado.pedidos.recibidos = [];
      return responder(route, { ok: true });
    }
    if (/^\/api\/familia\/invitaciones\/[\w-]+\/aceptar$/.test(ruta)) {
      estado.invitaciones = [];
      estado.miembros = [carlos({ rol: "dueno" }), yo({ rol: "miembro", desde: new Date().toISOString() })];
      return responder(route, vista());
    }
    if (ruta === "/api/usuarios/buscar") {
      return responder(route, { sugerencias: [{ handle: "carlos", nombre: "Carlos Rojas" }, { handle: "lucia", nombre: "Lucía Rojas" }] });
    }
    if (ruta === "/api/familia/invitaciones" && estado.miembros) {
      estado.miembros = [...estado.miembros, { ...carlos(), id: `p-${datos.handle}`, handle: datos.handle, nombre: "Lucía Rojas", estado: "invitado" }];
      return responder(route, vista());
    }
    if (ruta === "/api/familia/salir") {
      estado.miembros = null;
      return responder(route, vista());
    }
    return responder(route, {});
  });
}

const sinDesborde = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

test.beforeEach(async ({ context, page }) => {
  await entrar(context);
  await bienvenidaVista(page);
});

test("quien administra pasa la administración antes de poder salir", async ({ page }, info) => {
  const estado = nuevo();
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await expect(page.getByRole("heading", { name: "Familia Rojas" })).toBeVisible();
  const plan = page.getByRole("region", { name: "Plan Familia" });
  await expect(plan.getByText("Gratis durante el piloto")).toBeVisible();
  const resumen = page.getByRole("region", { name: /en tu familia$/ });
  await expect(resumen.getByText("$ 16,00")).toBeVisible();
  await expect(resumen.getByText("enviados entre ustedes en 3 envíos")).toBeVisible();
  await expect(plan.getByText("Después, US$ 2,99 al mes para toda la familia, hasta 5 personas.")).toBeVisible();

  await page.getByRole("button", { name: "Salir de la familia" }).click();
  await expect(page.getByText("Antes de salir, elige quién va a administrar la familia.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sí, salir" })).toHaveCount(0);
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("pasar.png"), fullPage: true });

  await page.getByRole("button", { name: "Pasar la administración a Carlos Rojas" }).click();
  const dialogo = page.getByRole("dialog", { name: "¿Pasar la administración a Carlos Rojas?" });
  await dialogo.getByRole("button", { name: "Sí, pasársela" }).click();
  await expect(dialogo).toBeHidden();
  expect(estado.miembros?.find((m) => m.id === "p-carlos")?.rol).toBe("dueno");

  // Ya no administra: salir no pide nada más.
  await page.getByRole("button", { name: "Salir de la familia" }).click();
  await expect(page.getByText("Dejarás de ver a tu familia y sus pedidos. Puedes volver si te invitan otra vez.")).toBeVisible();
  await page.getByRole("button", { name: "Sí, salir" }).click();
  await expect(page.getByRole("heading", { name: "Crea tu familia" })).toBeVisible();
});

test("crear la familia trae el nombre sugerido con el apellido, y se puede cambiar", async ({ page }) => {
  const estado = nuevo({ miembros: null, sugerido: "Familia Rojas" });
  let enviado = "";
  await simularFamilia(page, estado);
  page.on("request", (r) => {
    if (r.url().endsWith("/api/familia") && r.method() === "POST") enviado = r.postDataJSON().nombre;
  });
  await page.goto("/app/familia");
  const nombre = page.getByLabel("Nombre de la familia");
  await expect(nombre).toHaveValue("Familia Rojas");
  await nombre.fill("Los Rojas");
  await page.getByRole("button", { name: "Crear familia" }).click();
  await expect(page.getByRole("heading", { name: "Familia Rojas" })).toBeVisible();
  expect(enviado).toBe("Los Rojas");
});

test("rechazar un pedido con un motivo sugerido o escrito", async ({ page }, info) => {
  const estado = nuevo({ pedidos: { recibidos: [pedido()], enviados: [] } });
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByRole("button", { name: "Rechazar el pedido de Carlos Rojas" }).click();
  const dialogo = page.getByRole("dialog", { name: "¿Rechazar el pedido de Carlos Rojas?" });
  await dialogo.getByRole("button", { name: "Ahora no puedo" }).click();
  await expect(dialogo.getByLabel("Motivo (opcional)")).toHaveValue("Ahora no puedo");
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("rechazar.png") });
  await dialogo.getByRole("button", { name: "Rechazar pedido" }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByRole("heading", { name: "Te pidieron dinero" })).toHaveCount(0);
  expect(estado.rechazos).toEqual([{ codigo: "Pedido0001", motivo: "Ahora no puedo" }]);
});

test("rechazar sin motivo no manda motivo", async ({ page }) => {
  const estado = nuevo({ pedidos: { recibidos: [pedido()], enviados: [] } });
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByRole("button", { name: "Rechazar el pedido de Carlos Rojas" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Rechazar pedido" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(estado.rechazos).toEqual([{ codigo: "Pedido0001", motivo: undefined }]);
});

test("quien administra pone un límite, ve lo usado y lo quita", async ({ page }, info) => {
  const estado = nuevo({ miembros: [yo(), carlos({ usado: "120000000" })] });
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByRole("button", { name: "Límite para pedir de Carlos Rojas" }).click();
  const form = page.getByRole("form", { name: "Límite para pedir de Carlos Rojas" });
  await form.getByLabel("¿Cuánto puede pedir Carlos Rojas al mes?").fill("50");
  await form.getByRole("button", { name: "Guardar límite" }).click();
  await expect(form).toBeHidden();
  await expect(page.getByText("$ 12,00 de $ 50,00 este mes")).toBeVisible();
  expect(estado.miembros?.[1].limite).toBe("500000000");
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("limite.png"), fullPage: true });

  await page.getByRole("button", { name: "Límite para pedir de Carlos Rojas" }).click();
  await expect(form.getByLabel("¿Cuánto puede pedir Carlos Rojas al mes?")).toHaveValue("50");
  await form.getByRole("button", { name: "Quitar límite" }).click();
  await expect(page.getByText(/este mes$/)).toHaveCount(0);
  expect(estado.miembros?.[1].limite).toBeNull();
});

test("sin familia se explica para qué sirve y cuánto cuesta", async ({ page }, info) => {
  await simularFamilia(page, nuevo({ miembros: null, sugerido: "Familia Rojas" }));
  await page.goto("/app/familia");
  const para = page.getByRole("region", { name: "¿Para qué sirve una familia?" });
  await expect(para.getByText("Envíos gratis e instantáneos entre la familia")).toBeVisible();
  await expect(para.getByText("Gratis durante el piloto. Después, US$ 2,99 al mes para toda la familia, hasta 5 personas.")).toBeVisible();
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("sin-familia.png"), fullPage: true });
});

test("quitar a alguien pide confirmar con su nombre, y se puede arrepentir", async ({ page }) => {
  const estado = nuevo();
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByRole("button", { name: "Quitar a Carlos Rojas de la familia" }).click();
  const dialogo = page.getByRole("dialog", { name: "¿Quitar a Carlos Rojas de la familia?" });
  await dialogo.getByRole("button", { name: "No, dejarlo" }).click();
  await expect(dialogo).toBeHidden();
  expect(estado.miembros).toHaveLength(2);

  await page.getByRole("button", { name: "Quitar a Carlos Rojas de la familia" }).click();
  await dialogo.getByRole("button", { name: "Sí, quitar a Carlos Rojas" }).click();
  await expect(dialogo).toBeHidden();
  await expect(page.getByText("@carlos")).toHaveCount(0);
  expect(estado.miembros).toHaveLength(1);
});

test("enviar a un miembro abre Enviar con esa persona elegida", async ({ page }) => {
  await simularFamilia(page, nuevo());
  await page.goto("/app/familia");
  await expect(page.getByRole("link", { name: "Enviar dinero a Ana Rojas" })).toHaveCount(0);
  await page.getByRole("link", { name: "Enviar dinero a Carlos Rojas" }).click();
  await expect(page).toHaveURL(/\/app\/enviar\?a=carlos$/);
});

test("invitar sugiere personas mientras se escribe, sin las que ya están", async ({ page }) => {
  const estado = nuevo();
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByLabel("Invitar por usuario").fill("@ro");
  const sugerencias = page.getByRole("list", { name: "Sugerencias" });
  await expect(sugerencias.getByRole("button")).toHaveCount(1);
  await sugerencias.getByRole("button", { name: /Lucía Rojas/ }).click();
  await expect(page.getByLabel("Invitar por usuario")).toHaveValue("lucia");
  await expect(sugerencias).toBeHidden();
  await page.getByRole("button", { name: "Invitar", exact: true }).click();
  await expect(page.getByText("@lucia · Invitación enviada")).toBeVisible();
});

test("la ayuda dice qué ve la familia y qué no", async ({ page }) => {
  await simularFamilia(page, nuevo());
  await page.goto("/app/familia");
  await page.getByText("¿Qué puede ver mi familia?").click();
  await expect(page.getByText("Tu saldo y tus movimientos")).toBeVisible();
  await expect(page.getByText("Tu nombre y tu @usuario")).toBeVisible();
});

test("la lista de miembros se lee con lector de pantalla y se recorre con el teclado", async ({ page }) => {
  await simularFamilia(page, nuevo({ miembros: [yo(), carlos({ limite: "500000000", usado: "120000000" })] }));
  await page.goto("/app/familia");
  const lista = page.getByRole("list", { name: "Miembros de Familia Rojas" });
  await expect(lista.getByRole("listitem")).toHaveCount(2);
  await expect(lista.getByRole("listitem").nth(1)).toContainText("Carlos Rojas");
  await expect(lista.getByRole("meter", { name: "Lo que pidió Carlos Rojas este mes" })).toHaveAttribute("aria-valuenow", "24");
  // Con Tab se llega a Enviar y a Quitar de Carlos, en ese orden.
  await page.getByRole("link", { name: "Enviar dinero a Carlos Rojas" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Quitar a Carlos Rojas de la familia" })).toBeFocused();
});

test("pedir dinero en dos pasos: a quién y cuánto, y después para qué", async ({ page }, info) => {
  const estado = nuevo();
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  const pedir = page.getByRole("region", { name: "Pedir dinero" });
  await pedir.getByLabel("Monto").fill("30");
  await pedir.getByRole("button", { name: "Seguir" }).click();
  await expect(pedir.getByText("Le pides $ 30,00 a Carlos Rojas")).toBeVisible();
  await pedir.getByLabel("¿Para qué es?").fill("Pasaje a Cochabamba");
  await sinDesborde(page);
  await page.screenshot({ path: info.outputPath("pedir.png") });
  await pedir.getByRole("button", { name: "Pedir dinero" }).click();
  await expect(pedir.getByText("Le pediste $ 30,00 a Carlos Rojas. Te avisamos cuando responda.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Lo que pediste" }).getByText("Pasaje a Cochabamba")).toBeVisible();
  // Vuelve al primer paso, listo para otro pedido.
  await expect(pedir.getByLabel("Monto")).toHaveValue("");
});

test("quien tiene límite ve cuánto le queda para pedir", async ({ page }) => {
  await simularFamilia(page, nuevo({ miembros: [yo({ rol: "miembro", limite: "500000000", usado: "120000000" }), carlos({ rol: "dueno" })] }));
  await page.goto("/app/familia");
  await expect(page.getByRole("region", { name: "Pedir dinero" }).getByText("Este mes te quedan $ 38,00 para pedir, de tu límite de $ 50,00.")).toBeVisible();
});

test("aceptar una invitación lleva a la familia, y un pedido recibido se paga desde su enlace", async ({ page }) => {
  const invitacion = { familiaId: "f1", nombre: "Familia Rojas", invitadoPor: { nombre: "Carlos Rojas", handle: "carlos" }, creada: new Date().toISOString() };
  const estado = nuevo({ miembros: null, invitaciones: [invitacion], pedidos: { recibidos: [pedido()], enviados: [] } });
  await simularFamilia(page, estado);
  await page.goto("/app/familia");
  await page.getByRole("button", { name: "Unirme a Familia Rojas" }).click();
  await expect(page.getByRole("heading", { name: "Familia Rojas" })).toBeVisible();
  // Quien no administra no ve los botones de administrar.
  await expect(page.getByRole("button", { name: /^Quitar a/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pasar la administración" })).toHaveCount(0);

  const pagar = page.getByRole("region", { name: "Te pidieron dinero" }).getByRole("link", { name: "Pagar" });
  await expect(pagar).toHaveAttribute("href", "/pagar/Pedido0001");
});

test("en inglés, la familia se lee sin frases en español", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("idioma", "en"));
  await simularFamilia(page, nuevo({ miembros: [yo(), carlos({ limite: "500000000", usado: "120000000" })], pedidos: { recibidos: [pedido()], enviados: [pedido({ estado: "rechazado", motivo: "Ahora no puedo" })] } }));
  await page.goto("/app/familia");
  await expect(page.getByRole("heading", { name: "Family plan" })).toBeVisible();
  await expect(page.getByText("$ 12,00 of $ 50,00 this month")).toBeVisible();
  await expect(page.getByText("Free during the pilot")).toBeVisible();
  const texto = await page.locator("main").innerText();
  for (const frase of ["Pedir dinero", "Te pidieron", "Lo que pediste", "este mes", "Plan Familia", "Poner límite", "Cambiar límite", "Salir de la familia", "Quitar", "vence en", "Administra", "lugares"]) {
    expect(texto, frase).not.toContain(frase);
  }
});
