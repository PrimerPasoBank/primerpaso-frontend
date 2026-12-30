// Metadatos del enlace de un cobro (/pagar/<codigo>) para la vista previa que
// arman WhatsApp y otras apps al pegar el enlace: quién cobra, cuánto y por
// qué. Solo lo que ya muestra la página pública; nunca se indexa.
import type { Metadata } from "next";
import { montoDeCobro, type Cobro } from "@/lib/cobros/cobro";
import { MARCA } from "@/lib/negocio/marca";

const NO_INDEXAR = { index: false, follow: false };

export function metadatosDeCobro(c: Cobro | null): Metadata {
  if (!c) {
    const general = { title: "Pagar un cobro", description: "Abre el enlace para ver quién te cobra y cuánto." };
    return { title: `${general.title} · ${MARCA}`, description: general.description, openGraph: general, robots: NO_INDEXAR };
  }
  const titulo = c.stroops === null ? `${c.cobrador.nombre} te cobra «${c.concepto}»` : `${c.cobrador.nombre} te cobra ${montoDeCobro(c)}`;
  const descripcion = c.estado === "abierto" ? `${c.concepto}. Págalo con tu cuenta de ${MARCA}, sin costo.` : "Este cobro ya no está abierto.";
  return {
    title: `${titulo} · ${MARCA}`,
    description: descripcion,
    openGraph: { title: titulo, description: descripcion, siteName: MARCA },
    robots: NO_INDEXAR,
  };
}
