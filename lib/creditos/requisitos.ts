// Lo que hace falta para pedir un crédito, con su estado, para mostrarlo antes
// de enviar la solicitud. Los datos de estudiante ya están: sin ellos no se llega aquí.
import { fmt } from "@/lib/creditos/calculos";

export type EstadoRequisito = "listo" | "revision" | "pendiente";
export type Requisito = { texto: string; estado: EstadoRequisito; ayuda: string | null };

const usd = (n: number) => `$ ${fmt(n)}`;

export function requisitosParaPedir(d: {
  kycStatus: string | null;
  /** USDC en la cuenta; null si todavía no cargó. */
  saldo: number | null;
  garantia: number;
  conGarante: boolean;
}): Requisito[] {
  const identidad: Requisito =
    d.kycStatus === "approved"
      ? { texto: "Identidad verificada", estado: "listo", ayuda: null }
      : d.kycStatus === "rejected"
        ? { texto: "Identidad verificada", estado: "pendiente", ayuda: "La rechazamos: vuelve a enviarla desde el aviso de arriba." }
        : { texto: "Identidad verificada", estado: "revision", ayuda: "La estamos revisando: puedes enviar la solicitud igual." };

  const texto = `Garantía de ${usd(d.garantia)}`;
  let garantia: Requisito;
  if (d.conGarante) garantia = { texto, estado: "listo", ayuda: "La puede poner tu garante." };
  else if (d.saldo === null) garantia = { texto, estado: "pendiente", ayuda: "La apartas cuando aprueben la solicitud." };
  else if (d.saldo >= d.garantia) garantia = { texto, estado: "listo", ayuda: "Ya la tienes en tu saldo." };
  else
    garantia = {
      texto,
      estado: "pendiente",
      ayuda: `Te faltan ${usd(d.garantia - d.saldo)}. Puedes juntarlos hasta que aprueben la solicitud, o que tu garante la ponga.`,
    };
  return [identidad, garantia];
}
