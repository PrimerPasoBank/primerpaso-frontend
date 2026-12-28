"use client";
import { useT } from "@/lib/idioma/idioma";

import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import { cortarDir } from "@/lib/comun/format";
import { pedirApi } from "@/lib/comun/url-api";
import { olvidarConsultas } from "@/lib/comun/consulta";
import Notificaciones from "@/components/panel/Notificaciones";

export default function TopBar({
  nombre,
  rol,
  handle,
  wallet,
}: {
  nombre: string;
  rol: string | null;
  handle: string | null;
  wallet: string | null;
}) {
  const t = useT();
  const router = useRouter();

  async function salir() {
    await pedirApi("/api/auth/logout", { method: "POST" });
    olvidarConsultas();
    router.replace("/");
  }

  return (
    <header className="border-b-[3px] border-accent bg-white">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/">
          <Logo />
        </Link>
        <div className="flex items-center gap-4">
          <Notificaciones />
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-ink">{nombre}</p>
            <p className="text-xs text-ink/50">
              {{ operator: "Operador", admin: "Administrador" }[rol ?? ""] ?? (handle ? `@${handle}` : "—")}
              {wallet ? ` · ${cortarDir(wallet)}` : ""}
            </p>
          </div>
          <button
            onClick={salir}
            className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold text-ink/70 transition hover:border-rose-300 hover:text-coral"
          >{t("Salir")}</button>
        </div>
      </div>
    </header>
  );
}
