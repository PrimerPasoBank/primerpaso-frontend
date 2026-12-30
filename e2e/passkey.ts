// Passkey de prueba para e2e: un autenticador virtual de WebAuthn (por CDP,
// solo en Chromium y Edge) con una credencial P-256 para localhost. Firma de
// verdad: la página recibe una aserción real, como con Windows Hello o la huella.
import { createHash, generateKeyPairSync, randomBytes, verify } from "node:crypto";
import type { Page } from "@playwright/test";

export async function conPasskey(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: { protocol: "ctap2", transport: "internal", hasResidentKey: true, hasUserVerification: true, isUserVerified: true },
  });
  const id = randomBytes(16);
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  await cdp.send("WebAuthn.addCredential", {
    authenticatorId,
    credential: {
      credentialId: id.toString("base64"),
      isResidentCredential: false,
      rpId: "localhost",
      privateKey: privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
      signCount: 0,
    },
  });
  return {
    /** Lo que el backend manda en `passkey` al preparar un envío. */
    pedido: () => ({ desafio: randomBytes(32).toString("base64url"), credencialId: id.toString("base64url"), rpId: "localhost" }),
    /** true si la firma de la aserción es de esta passkey (como la revisa el contrato de la cuenta). */
    verificar: (a: { authenticatorData: string; clientDataJSON: string; signature: string }) => {
      const datos = Buffer.concat([Buffer.from(a.authenticatorData, "base64url"), createHash("sha256").update(Buffer.from(a.clientDataJSON, "base64url")).digest()]);
      return verify("sha256", datos, publicKey, Buffer.from(a.signature, "base64url"));
    },
    /** Cuántas veces firmó la passkey. */
    firmas: async () => (await cdp.send("WebAuthn.getCredentials", { authenticatorId })).credentials[0].signCount,
  };
}
