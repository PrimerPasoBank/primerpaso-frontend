import RegistroWizard from "@/components/registro/RegistroWizard";

export const metadata = { title: "Crear cuenta · PrimerPaso" };
// Lee la sesión al montarse: no se prerenderiza.
export const instant = false;

export default function RegistroPage() {
  return <RegistroWizard />;
}
