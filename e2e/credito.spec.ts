// Crédito con una sesión de prueba (e2e/sesion.ts) y un backend simulado en
// memoria: cada prueba arma su propio estado (docs/api-credito.md del backend).
import { expect, test, type Page, type Route } from "@playwright/test";
import { bienvenidaVista, entrar } from "./sesion";

const AHORA = Date.now();
const WALLET = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

type Estado = {
  solicitudes: unknown[];
  prestamos: unknown[];
  credito: unknown;
  detalle?: unknown;
  rutas: Record<string, unknown>;
  pedidos: { ruta: string; cuerpo: unknown }[];
};

const SETTINGS = {
  max_ltv_bps: 8000, rate_bps: 800, origination_fee_bps: 100, late_fee_bps: 200,
  min_amount_usd: 100, max_amount_usd: 3000, max_installments: 12,
};
const credito = (perfil = {}) => ({
  saldoUsdc: 50,
  perfil: { address: WALLET, puntaje: 500, aTiempo: 0, atrasadas: 0, defaults: 0, prestamosPagados: 0, credencial: null, ...perfil },
});
const solicitud = (extra = {}) => ({
  id: "sol-1",
  student_id: "00000000-0000-4000-8000-000000000001",
  guarantor_id: null,
  purpose: "tuition",
  purpose_detail: null,
  amount_usd: 1000,
  collateral_amount: 1250,
  installments: 10,
  rate_bps: 800,
  status: "approved",
  rejection_reason: null,
  created_at: new Date(AHORA).toISOString(),
  garantiaDepositada: false,
  ...extra,
});
const DIA = 86_400_000;
const enDias = (n: number) => new Date(AHORA + n * DIA).toISOString();
const prestamo = { id: "loan-7", student_id: "00000000-0000-4000-8000-000000000001", onchain_loan_id: 7, status: "active", principal: 1000, opened_at: enDias(-40), closed_at: null };
/** Préstamo de $1.000 en 10 cuotas: pagó 1, la 2 vence en 5 días (o venció, con `atraso`). */
const detalle = (cotizacion = {}) => ({
  prestamo: {
    onchain_loan_id: 7, principal: 1000, origination_fee: 10, collateral_initial: 1250, collateral_released: 125, collateral_locked: 1125,
    principal_paid: 100, interest_paid: 6.67, outstanding: 900, installments: 10, rate_bps: 800, status: "active",
    opened_at: enDias(-40), opened_tx_hash: null, depositor_address: WALLET, borrower_address: WALLET,
  },
  cadena: null,
  cotizacion: {
    interes: 6, capitalProximaCuota: 100, totalProximaCuota: 106, saldoCapital: 900, vence: enDias(5),
    vencido: 0, enMora: false, liquidable: false, recargo: 0, cobroDesde: null, ...cotizacion,
  },
  cuotas: Array.from({ length: 10 }, (_, i) => ({
    id: `c${i + 1}`, number: i + 1, due_at: enDias(-10 + 30 * i), principal_due: 100, interest_due: 6,
    status: i === 0 ? "paid" : "pending", paid_at: i === 0 ? enDias(-11) : null,
  })),
  pagos: [],
  garantia: [],
  reclamos: [],
});
const conPrestamo = (cotizacion = {}) => nuevo({ prestamos: [prestamo], detalle: detalle(cotizacion) });
const nuevo = (extra: Partial<Estado> = {}): Estado => ({ solicitudes: [], prestamos: [], credito: credito(), rutas: {}, pedidos: [], ...extra });

/** Backend en memoria para lo que pide Crédito; lo demás responde vacío. */
async function simularCredito(page: Page, estado: Estado) {
  await page.route("**/api/**", (route: Route) => {
    const req = route.request();
    const url = new URL(req.url());
    const ruta = url.pathname;
    if (req.method() !== "GET") estado.pedidos.push({ ruta, cuerpo: req.postDataJSON?.() ?? null });
    if (ruta in estado.rutas) return route.fulfill({ json: estado.rutas[ruta] });
    if (ruta === "/api/settings") return route.fulfill({ json: { settings: SETTINGS } });
    if (ruta === "/api/cotizacion") return route.fulfill({ json: { cotizacion: { bobPorUsd: "6.96", fuente: "BCB", actualizada: new Date(AHORA).toISOString() } } });
    if (ruta === "/api/applications" && req.method() === "POST") {
      const d = req.postDataJSON();
      estado.solicitudes = [solicitud({ status: "submitted", amount_usd: d.amountUsd, installments: d.installments, purpose: d.purpose, collateral_amount: d.amountUsd * 1.25 })];
      return route.fulfill({ status: 201, json: { solicitud: estado.solicitudes[0] } });
    }
    if (ruta === "/api/applications") return route.fulfill({ json: { solicitudes: estado.solicitudes, periodoSegundos: 2_592_000 } });
    if (ruta === "/api/loans/status" && url.searchParams.get("loanId")) return route.fulfill({ json: estado.detalle });
    if (ruta === "/api/loans/status") return route.fulfill({ json: { prestamos: estado.prestamos } });
    if (ruta === "/api/credit") return route.fulfill({ json: estado.credito });
    if (ruta === "/api/invitations") return route.fulfill({ json: { invitaciones: [] } });
    if (ruta === "/api/familia/garantes") return route.fulfill({ json: { garantes: [] } });
    return route.fulfill({ json: {} });
  });
}

test.beforeEach(async ({ context, page }) => {
  await entrar(context);
  await bienvenidaVista(page);
});

test("el simulador del panel muestra la primera cuota en dólares y en bolivianos", async ({ page }) => {
  await simularCredito(page, nuevo());
  await page.goto("/app/credito");
  const cuota = page.getByTestId("primera-cuota");
  await expect(cuota).toContainText("$ 106,67");
  await expect(cuota).toContainText("≈ Bs 742,42");
  await expect(cuota).toContainText("Las siguientes bajan un poco");
});


test("la solicitud aprobada dice cuánto recibes con la comisión vigente, no una fija", async ({ page }) => {
  const estado = nuevo({ solicitudes: [solicitud()] });
  estado.rutas["/api/settings"] = { settings: { ...SETTINGS, origination_fee_bps: 150 } };
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await expect(page.getByText("Recibes $ 985 (lo que pediste menos la comisión del 1,5%) directo en tu cuenta.")).toBeVisible();
});

test("el botón de pago dice cuánto se paga y manda esa cuota a preparar", async ({ page }) => {
  const estado = conPrestamo();
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "Pagar $ 106" }).click();
  await expect(page.getByText("Para firmar operaciones, crea tu cuenta con passkey en Perfil")).toBeVisible();
  expect(estado.pedidos).toContainEqual({ ruta: "/api/payments/prepare", cuerpo: { loanId: 7 } });
});

test("con dos cuotas vencidas dice cuánto se debe, cómo ponerse al día y el recargo", async ({ page }, info) => {
  await simularCredito(page, conPrestamo({ enMora: true, vence: enDias(-35), vencido: 212, recargo: 4.24, cobroDesde: enDias(2) }));
  await page.goto("/app/credito");
  const pasos = page.getByRole("list", { name: "Cómo ponerte al día" });
  await expect(pasos.getByRole("listitem")).toHaveText([
    "Debes $ 212 en total. Paga $ 106 ahora y repite hasta ponerte al día.",
    "Pagar tarde no tiene recargo, pero cada cuota con atraso resta 40 puntos a tu historial.",
    "Si se cobra de tu garantía, se suma un recargo de $ 4,24.",
  ]);
  await expect(page.getByRole("button", { name: "Pagar $ 106" })).toBeVisible();
  await page.screenshot({ path: info.outputPath("atraso.png"), fullPage: true });
});

test("al día no aparecen los pasos del atraso", async ({ page }) => {
  await simularCredito(page, conPrestamo());
  await page.goto("/app/credito");
  await expect(page.getByRole("button", { name: "Pagar $ 106" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Cómo ponerte al día" })).toHaveCount(0);
});

test("pagar todo hoy muestra el total y lo que te ahorras, y manda a pagar ese monto exacto", async ({ page }) => {
  const estado = conPrestamo();
  estado.rutas["/api/loans/adelanto"] = { adelanto: { capital: 900, interes: 6.0000001, total: 906.0000001, ahorro: 24 } };
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "¿Cuánto cuesta pagar todo hoy?" }).click();
  const adelanto = page.getByRole("region", { name: "Pagar todo hoy" });
  await expect(adelanto).toContainText("Pagas $ 906 hoy: $ 900 de capital y $ 6 de interés de este mes.");
  await expect(adelanto).toContainText("Te ahorras $ 24 de interés de los meses que faltan.");
  await adelanto.getByRole("button", { name: "Pagar todo: $ 906" }).click();
  await expect(page.getByText("Para firmar operaciones, crea tu cuenta con passkey en Perfil")).toBeVisible();
  expect(estado.pedidos).toContainEqual({ ruta: "/api/payments/prepare", cuerpo: { loanId: 7, principalUsd: 900, interestUsd: 6.0000001 } });
});

test("si no se puede calcular el adelanto, dice qué pasó", async ({ page }) => {
  const estado = conPrestamo();
  await simularCredito(page, estado);
  await page.route("**/api/loans/adelanto**", (r) => r.fulfill({ status: 502, json: { error: "No pudimos calcular cuánto te falta. Intenta de nuevo en un momento" } }));
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "¿Cuánto cuesta pagar todo hoy?" }).click();
  await expect(page.getByText("No pudimos calcular cuánto te falta. Intenta de nuevo en un momento")).toBeVisible();
});

test("el pago adelantado se lee en inglés", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("idioma", "en"));
  const estado = conPrestamo();
  estado.rutas["/api/loans/adelanto"] = { adelanto: { capital: 900, interes: 6, total: 906, ahorro: 24 } };
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "How much to pay it all off today?" }).click();
  const adelanto = page.getByRole("region", { name: "Pay it all off today" });
  await expect(adelanto).toContainText("You save $ 24 of interest for the remaining months.");
  await expect(adelanto.getByRole("button", { name: "Not now" })).toBeVisible();
});

test("el calendario de cuotas se lee con lector de pantalla y entra en el celular", async ({ page }) => {
  await simularCredito(page, conPrestamo());
  await page.goto("/app/credito");
  const tabla = page.getByRole("table", { name: "Calendario de cuotas del préstamo #7" });
  // En el celular, capital e interés van juntos en "Monto" para que entre todo.
  const celular = page.viewportSize()!.width < 640;
  await expect(tabla.getByRole("columnheader")).toHaveText(
    celular ? ["Cuota", "Vence", "Monto", "Estado"] : ["Cuota", "Vence", "Capital", "Interés (est.)", "Estado"],
  );
  await expect(tabla.getByRole("rowheader")).toHaveCount(10);
  await expect(tabla.getByRole("row", { name: /^2 / })).toContainText(celular ? "$ 106" : "$ 100");
  // Entra sin desplazarse de costado, con margen: las fuentes de Linux (CI) son
  // un poco más anchas que las de Windows.
  const sobra = await tabla.evaluate((t) => {
    // Lo que el contenido necesita, sin estirarse al ancho de la tarjeta.
    t.style.width = "max-content";
    const necesita = t.getBoundingClientRect().width;
    t.style.width = "";
    return t.parentElement!.clientWidth - necesita;
  });
  expect(sobra).toBeGreaterThanOrEqual(8);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

const explicacion = {
  puntaje: 520,
  nivel: "En construcción",
  partes: [
    { texto: "Todos empiezan con 500", puntos: 500 },
    { texto: "3 cuotas a tiempo", puntos: 60 },
    { texto: "1 cuota con atraso", puntos: -40 },
  ],
  consejo: "Un atraso resta 40 puntos: paga antes de la fecha y recuperas 20 por cuota.",
};

test("el historial explica de dónde sale el puntaje, el nivel y qué hacer para subirlo", async ({ page }) => {
  await simularCredito(page, nuevo({ credito: { ...credito({ puntaje: 520, aTiempo: 3, atrasadas: 1 }), explicacion } }));
  await page.goto("/app/credito");
  const partes = page.getByRole("list", { name: "De dónde sale tu puntaje" });
  await expect(partes.getByRole("listitem")).toHaveText(["Todos empiezan con 500+500", "3 cuotas a tiempo+60", "1 cuota con atraso−40"]);
  await expect(page.getByText("Nivel: En construcción")).toBeVisible();
  await expect(page.getByText("Un atraso resta 40 puntos: paga antes de la fecha y recuperas 20 por cuota.")).toBeVisible();
});

test("la explicación del puntaje se lee en inglés", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("idioma", "en"));
  await simularCredito(page, nuevo({ credito: { ...credito({ puntaje: 520, aTiempo: 3, atrasadas: 1 }), explicacion } }));
  await page.goto("/app/credito");
  const partes = page.getByRole("list", { name: "Where your score comes from" });
  await expect(partes.getByRole("listitem")).toHaveText(["Everyone starts at 500+500", "3 on-time payments+60", "1 late payment−40"]);
  await expect(page.getByText("Level: Building")).toBeVisible();
  await expect(page.getByText("A late payment takes off 40 points: pay before the date and you win back 20 per payment.")).toBeVisible();
});

test("sin explicación (backend anterior) la tarjeta se ve igual que antes", async ({ page }) => {
  await simularCredito(page, nuevo());
  await page.goto("/app/credito");
  await expect(page.getByText("Cuotas a tiempo")).toBeVisible();
  await expect(page.getByRole("list", { name: "De dónde sale tu puntaje" })).toHaveCount(0);
});

test("antes de firmar se ve la tasa, el costo total y el recargo vigentes", async ({ page }) => {
  const estado = nuevo({ solicitudes: [solicitud({ garantiaDepositada: true })] });
  estado.rutas["/api/settings"] = { settings: { ...SETTINGS, origination_fee_bps: 150, late_fee_bps: 300 } };
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  const resumen = page.getByRole("region", { name: "Antes de confirmar, revisa tu crédito" });
  await expect(resumen).toContainText("$ 985 (el monto menos 1,5% de comisión)");
  await expect(resumen).toContainText("8% al año sobre lo que todavía debes");
  // Interés $36,67 + comisión $15: el costo real del crédito.
  await expect(resumen).toContainText("$ 51,67 (5,16% de lo que pides)");
  await expect(resumen).toContainText("más un recargo del 3% sobre lo vencido");
  const confirmar = resumen.getByRole("button", { name: "Confirmar y recibir el dinero" });
  await expect(confirmar).toBeDisabled();
  await resumen.getByLabel("Entiendo y acepto estas condiciones.").check();
  await expect(confirmar).toBeEnabled();
});

test("al terminar de pagar celebra, no promete la garantía a quien no la puso y enlaza la credencial", async ({ page }) => {
  await simularCredito(page, nuevo({ prestamos: [{ ...prestamo, status: "repaid", closed_at: enDias(-1) }] }));
  await page.goto("/app/credito");
  await expect(page.getByText("Terminaste de pagar tu préstamo #7")).toBeVisible();
  await expect(page.getByText("La garantía volvió completa a quien la puso y ganaste tu credencial de buen pagador", { exact: false })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver mi credencial" })).toHaveAttribute("href", `/verificar/${WALLET}`);
});

test("pedir un crédito: simula, elige el monto, envía y queda en revisión", async ({ context, page }, info) => {
  await entrar(context, { estudiante: true });
  const estado = nuevo();
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await page.locator("#sim-monto").fill("1500");
  await page.getByRole("button", { name: "Quiero este préstamo" }).click();
  await expect(page.getByText("Solicitud: $ 1.500 en 10 cuotas")).toBeVisible();
  await page.getByLabel("¿Para qué es?").selectOption("laptop");
  await page.getByRole("button", { name: "Enviar solicitud" }).click();
  await expect(page.getByText("Un operador revisa la solicitud, normalmente en menos de 24 h.", { exact: false })).toBeVisible();
  await expect(page.getByText("junta $ 1.875 de garantía o invita a un garante para que la ponga por ti.")).toBeVisible();
  expect(estado.pedidos).toContainEqual({ ruta: "/api/applications", cuerpo: { amountUsd: 1500, installments: 10, purpose: "laptop" } });
  await page.screenshot({ path: info.outputPath("pedido.png"), fullPage: true });
});

test("el simulador explica la garantía en pasos con los montos elegidos", async ({ page }) => {
  await simularCredito(page, nuevo());
  await page.goto("/app/credito");
  const pasos = page.getByRole("list", { name: "Cómo funciona tu garantía" });
  await expect(pasos.getByRole("listitem")).toHaveText([
    /Apartas \$ 1\.250 de tu saldo/,
    "2Cada cuota que pagas te devuelve $ 125.",
    /Con la última cuota recuperas todo/,
  ]);
  await page.locator("#sim-monto").fill("2000");
  await expect(pasos.getByRole("listitem").first()).toContainText("Apartas $ 2.500");
});

test("en Respaldos se explica qué significa respaldar, con el recargo vigente", async ({ page }) => {
  const estado = nuevo();
  estado.rutas["/api/settings"] = { settings: { ...SETTINGS, late_fee_bps: 300 } };
  await simularCredito(page, estado);
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "Respaldos" }).click();
  const respaldar = page.getByRole("region", { name: "Qué significa respaldar" });
  await expect(respaldar.getByRole("listitem")).toHaveText([
    "Apartas la garantía desde tu saldo. No es un pago: es tu dinero guardado, y vuelve.",
    "Te vuelve una parte con cada cuota que paga el estudiante.",
    "Si no paga, pasado el plazo de gracia se cobra de tu garantía lo que debe, más un recargo del 3%. El resto vuelve a ti.",
    "Puedes pagar una cuota por el estudiante desde el detalle del préstamo para que no se cobre de tu garantía.",
  ]);
});

test("antes de enviar la solicitud se ve qué requisitos están listos y cuánto falta de garantía", async ({ context, page }) => {
  await entrar(context, { estudiante: true });
  await simularCredito(page, nuevo({ credito: { ...credito(), saldoUsdc: 1000 } }));
  await page.goto("/app/credito");
  await page.getByRole("button", { name: "Quiero este préstamo" }).click();
  const lista = page.getByRole("list", { name: "Lo que necesitas" });
  await expect(lista.getByRole("listitem")).toHaveText([
    "✓Identidad verificada: Listo",
    "!Garantía de $ 1.250: FaltaTe faltan $ 250. Puedes juntarlos hasta que aprueben la solicitud, o que tu garante la ponga.",
  ]);
});
