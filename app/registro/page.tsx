import { connection } from "next/server";
import RegistroWizard from "@/components/registro/RegistroWizard";
import { rutaDeVuelta } from "@/lib/sesion/volver";

export const metadata = { title: "Crear cuenta · PrimerPaso" };
// Lee la sesión al montarse y ?volver= (a dónde ir al terminar): no se prerenderiza.
export const instant = false;

export default async function RegistroPage({ searchParams }: { searchParams: Promise<{ volver?: string }> }) {
  await connection();
  const { volver } = await searchParams;
  return <RegistroWizard volver={rutaDeVuelta(volver) ?? undefined} />;
}
