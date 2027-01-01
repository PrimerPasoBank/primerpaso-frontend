// La garantía en palabras, con los montos del simulador: cuánto se aparta,
// cuánto vuelve con cada cuota y cuándo se usa.
import { fmt, type Simulacion } from "@/lib/creditos/calculos";

const usd = (n: number) => `$ ${fmt(n)}`;
const FINAL = "Solo si no pagas se cobra de ahí lo que debes.";

export function pasosDeLaGarantia(s: Simulacion): string[] {
  const apartas = `Apartas ${usd(s.garantia)} de tu saldo. Sigue siendo tuyo: queda guardado mientras pagas.`;
  if (s.cuotas === 1) return [apartas, `Al pagar la cuota recuperas todo. ${FINAL}`];
  return [
    apartas,
    `Cada cuota que pagas te devuelve ${usd(s.calendario[0].garantiaLiberada)}.`,
    `Con la última cuota recuperas todo. ${FINAL}`,
  ];
}
