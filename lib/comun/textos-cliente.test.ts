// Lo que lee un cliente no lleva jerga de la red ni del código: se revisa el
// texto de las pantallas de la cuenta, la landing, el registro y los avisos.
// El panel del equipo queda fuera. Ver docs/voz-y-tono.md en el backend.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = join(__dirname, "..", "..");
const CARPETAS = [
  "components/auth",
  "components/cobros",
  "components/cuenta",
  "components/familia",
  "components/landing",
  "components/registro",
  "components/comun/SimuladorPrestamo.tsx",
  "components/credito",
  "components/panel/PanelEstudiante.tsx",
  "components/panel/PanelGarante.tsx",
  "components/panel/DetallePrestamo.tsx",
  "components/panel/TarjetaCredito.tsx",
  "components/panel/ConseguirUsdc.tsx",
  "lib/creditos/avisos.ts",
  "lib/creditos/camino.ts",
  "lib/pagos/describir.ts",
  "lib/negocio/textos.ts",
  "lib/negocio/preguntas.ts",
  "lib/negocio/bienvenida.ts",
  "lib/pagos/enviar.ts",
  "lib/pagos/recibir.ts",
  "lib/cuenta/passkey.ts",
  "lib/pagos/movimientos-vista.ts",
];
const JERGA = /\b(stellar|soroban|usdc|xdr|wallet|trustline|stroops?|testnet|mvp|hash|blockchain|on-?chain|ledger|smart contract|contrato inteligente|ltv)\b/i;

/**
 * Donde se nombra la red a propósito: Recibir dice qué elegir en la otra app
 * (allí se llama USDC en Stellar) y el pie de la landing da crédito a la tecnología.
 */
const PERMITIDAS: Record<string, RegExp> = {
  "components/cuenta/Recibir.tsx": /^(USDC|Stellar)$/,
  "components/landing/Footer.tsx": /^Hecho con Stellar · Soroban · Next\.js$/,
};

function archivos(ruta: string): string[] {
  if (!statSync(ruta).isDirectory()) return [ruta];
  return readdirSync(ruta).flatMap((n) => archivos(join(ruta, n)));
}

/** Texto visible: lo que va entre etiquetas JSX y los literales con espacios (frases). */
export function textos(codigo: string): string[] {
  const sinComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  // Sin "=" ni ";": así no confunde un genérico como useState<A>(...)<B> con texto.
  const jsx = [...sinComentarios.matchAll(/>([^<>{}=;]*[A-Za-zÁÉÍÓÚáéíóúñ][^<>{}=;]*)</g)].map((m) => m[1]);
  const literales = [...sinComentarios.matchAll(/(["'`])((?:\\.|(?!\1)[^\n])* (?:\\.|(?!\1)[^\n])*)\1/g)].map((m) => m[2]);
  return [...jsx, ...literales].map((t) => t.replace(/\$\{[^}]*\}/g, "").replace(/\s+/g, " ").trim()).filter(Boolean);
}

describe("textos para clientes", () => {
  const revisados = CARPETAS.flatMap((c) => archivos(join(RAIZ, c)))
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    .map((f) => relative(RAIZ, f).split(sep).join("/"));

  it("revisa las pantallas que ve el cliente", () => {
    expect(revisados.length).toBeGreaterThan(20);
  });

  it("ninguna frase lleva jerga técnica", () => {
    const conJerga = revisados.flatMap((f) =>
      textos(readFileSync(join(RAIZ, f), "utf8"))
        .filter((t) => JERGA.test(t) && !PERMITIDAS[f]?.test(t))
        .map((t) => `${f}: ${t}`),
    );
    expect(conJerga).toEqual([]);
  });

  it("detecta la jerga en JSX y en literales", () => {
    const t = textos(`const a = "Conecta tu wallet"; return <p>Recibe USDC</p>;`);
    expect(t).toEqual(expect.arrayContaining(["Conecta tu wallet", "Recibe USDC"]));
  });
});
