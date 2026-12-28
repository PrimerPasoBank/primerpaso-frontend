"use client";
import { useT } from "@/lib/idioma/idioma";
// Enlaces de email que traen la sesión en el #hash (ej. la invitación de un
// operador). El navegador lee el fragmento y el backend abre la sesión.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alerta, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import type { UsuarioDeSesion } from "@/lib/sesion/usuario";

async function abrirSesionDelHash(): Promise<string | null> {
  const p = new URLSearchParams(window.location.hash.slice(1));
  const access_token = p.get("access_token");
  const refresh_token = p.get("refresh_token");
  if (!access_token || !refresh_token) return null;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  await api("/api/auth/confirmar", { access_token, refresh_token });
  const { user } = await api<{ user: UsuarioDeSesion | null }>("/api/auth/me");
  if (!user) return null;
  if (user.pasoPendiente) return "/registro";
  return user.esStaff ? "/panel" : "/app";
}

export default function ConfirmarPage() {
  const t = useT();
  const router = useRouter();
  const [fallo, setFallo] = useState(false);
  const confirmacion = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    confirmacion.current ??= abrirSesionDelHash().catch(() => null);
    let activo = true;
    void confirmacion.current.then((destino) => {
      if (!activo) return;
      if (destino) router.replace(destino);
      else setFallo(true);
    });
    return () => { activo = false; };
  }, [router]);

  return (
    <main className="grid min-h-screen place-items-center px-4">
      {fallo ? (
        <div className="max-w-md space-y-3 text-center">
          <Alerta tipo="error">{t("El enlace no es válido o ya venció.")}</Alerta>
          <Link href="/ingresar" className="font-semibold text-brandink">{t("Ir a ingresar")}</Link>
        </div>
      ) : (
        <Spinner className="h-6 w-6" />
      )}
    </main>
  );
}
