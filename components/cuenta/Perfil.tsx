"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { usePollar } from "@pollar/react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { BotonCopiar } from "@/components/cuenta/piezas";
import { api, ES_TESTNET, fondearPrueba } from "@/lib/comun/cliente";
import type { Usuario } from "@/lib/sesion/usuario";

const IDENTIDAD: Record<string, string> = { pending: "En revisión", approved: "Verificada", rejected: "Rechazada" };

export default function Perfil({ user }: { user: Usuario }) {
  const router = useRouter();
  const { getClient } = usePollar();
  const [ocupado, setOcupado] = useState<"" | "fondeo" | "salir">("");
  const [aviso, setAviso] = useState<{ tipo: "error" | "success"; t: string } | null>(null);

  async function hacer(que: "fondeo" | "salir", fn: () => Promise<void>) {
    setAviso(null);
    setOcupado(que);
    try {
      await fn();
    } catch (e) {
      setAviso({ tipo: "error", t: (e as Error).message });
    } finally {
      setOcupado("");
    }
  }

  return (
    <div className="space-y-4">
      <section className="nb-card p-6 text-center">
        <h1 className="break-words text-2xl font-bold text-ink">{user.fullName || `@${user.handle}`}</h1>
        <p className="mt-1 break-all text-ink/60">@{user.handle}</p>
        <div className="mt-4">
          <BotonCopiar texto={`@${user.handle}`}>Copiar mi usuario</BotonCopiar>
        </div>
      </section>

      <dl className="nb-card flex items-center justify-between gap-3 px-5 py-4 text-sm">
        <dt className="font-semibold text-ink">Identidad</dt>
        <dd className="text-right text-ink/70">{IDENTIDAD[user.kycStatus ?? ""] ?? "Se pide solo para usar Crédito"}</dd>
      </dl>

      {ES_TESTNET && (
        <section className="nb-card p-5">
          <h2 className="font-bold text-ink">Activar cuenta y dinero de prueba</h2>
          <p className="mt-1 text-sm text-ink/60">Deja tu cuenta lista y recibe 1.500 USDC de prueba, sin valor real.</p>
          <Boton
            variant="secondary"
            className="mt-4 min-h-12 w-full"
            disabled={!!ocupado}
            onClick={() => hacer("fondeo", async () => {
              await fondearPrueba(getClient());
              setAviso({ tipo: "success", t: "Listo. Ya tienes dinero de prueba en tu cuenta." });
            })}
          >
            {ocupado === "fondeo" && <Spinner />} Conseguir dinero de prueba
          </Boton>
        </section>
      )}

      {aviso && <Alerta tipo={aviso.tipo}>{aviso.t}</Alerta>}

      <Boton
        variant="secondary"
        className="min-h-12 w-full"
        disabled={!!ocupado}
        onClick={() => hacer("salir", async () => {
          await api("/api/auth/logout", undefined, "POST");
          router.replace("/");
        })}
      >
        {ocupado === "salir" && <Spinner />} Cerrar sesión
      </Boton>
    </div>
  );
}
