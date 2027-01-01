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
    if (ruta === "/api/applications") return route.fulfill({ json: { solicitudes: estado.solicitudes, periodoSegundos: 2_592_000 } });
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
