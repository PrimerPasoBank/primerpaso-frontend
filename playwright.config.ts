import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: 1,
  // Sin animaciones ni desplazamiento suave: un clic nunca cae mientras la página se mueve.
  use: { baseURL: "http://localhost:3200", trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "movil-pequeno", use: { viewport: { width: 320, height: 740 }, isMobile: true } },
    { name: "movil", use: { viewport: { width: 390, height: 844 }, isMobile: true } },
    { name: "escritorio", use: { viewport: { width: 1440, height: 1000 } } },
  ],
  webServer: [
    // Hace de Supabase Auth y de /api/auth/me para poder entrar a /app (ver e2e/servidor-falso.mjs).
    { command: "node e2e/servidor-falso.mjs", url: "http://127.0.0.1:54321/salud", reuseExistingServer: false },
    {
      command: "npx next dev -p 3200",
      url: "http://localhost:3200",
      reuseExistingServer: false,
      timeout: 120_000,
      // Valores ficticios solo para pruebas locales, sin Supabase ni backend reales:
      // el servidor falso atiende la sesión y lo demás de /api se simula en cada prueba.
      env: {
        PRUEBAS_E2E: "1",
        NEXT_PUBLIC_API_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "clave-publica-de-pruebas",
        NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
        NEXT_PUBLIC_GOOGLE_AUTH_ENABLED: "false",
      },
    },
  ],
});
