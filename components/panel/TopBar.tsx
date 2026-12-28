"use client";
import { useT } from "@/lib/idioma/idioma";

import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import Icono from "@/components/comun/Icono";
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
            className="flex min-h-11 items-center gap-1.5 rounded-full bg-cream px-4 text-sm font-bold text-brandink transition hover:bg-brand/10"
          >
            {t("Salir")}
            <Icono d="M14 4h4a2 2 0 012 2v12a2 2 0 01-2 2h-4M10 8l-4 4 4 4M6 12h10" size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
