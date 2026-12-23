import { redirect } from "next/navigation";
import { connection } from "next/server";
import { usuarioDeSesion } from "@/lib/sesion/servidor";
import { cierreDeStaff, destinoPara } from "@/lib/sesion/usuario";
import { AvisoMfaTestnet, VerificacionMfa } from "@/components/panel/MfaStaff";
import TopBar from "@/components/panel/TopBar";
import PanelOperador from "@/components/panel/PanelOperador";
import PanelAdmin from "@/components/panel/PanelAdmin";

export const metadata = { title: "Panel del equipo · PrimerPaso" };

// Lee la sesión (cookies) en cada petición: ruta dinámica, no prerenderizable.
export const instant = false;

export default async function PanelPage() {
  await connection();
  const user = await usuarioDeSesion();
  // Sin sesión, con el registro a medias o si es cliente: a su lugar.
  const destino = destinoPara(user, "panel");
  if (destino || !user) redirect(destino ?? "/ingresar");
  const nombre = user.fullName ?? user.email;

  // Reglas del staff (las evalúa el backend): sesión de 12 h, sin Google y MFA si es obligatorio.
  const exigirMfa = user.exigirMfa;
  const cierre = cierreDeStaff(user);
  if (cierre) redirect(`/salir?error=${cierre}`);
  const mfaPendiente = !user.staff.ok;

  return (
    <main className="min-h-screen bg-cream">
      <TopBar nombre={nombre} rol={user.role} handle={user.handle} wallet={user.wallet} />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {mfaPendiente && (
          <div className="mx-auto max-w-md">
            <VerificacionMfa obligatoria />
          </div>
        )}
        {user.esStaff && !exigirMfa && (
          <AvisoMfaTestnet configurado={user.mfaConfigurado} verificadoAhora={user.sesion.aal === "aal2"} />
        )}
        {user.role === "operator" && !mfaPendiente && <PanelOperador nombre={nombre} />}
        {user.role === "admin" && !mfaPendiente && <PanelAdmin nombre={nombre} adminId={user.id} />}
      </div>
    </main>
  );
}
