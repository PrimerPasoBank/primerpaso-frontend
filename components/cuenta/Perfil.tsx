"use client";
import { useState } from "react";
import { usePollar } from "@pollar/react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";
import { ES_TESTNET, fondearPrueba } from "@/lib/comun/cliente";
import type { Usuario } from "@/lib/sesion/usuario";

const IDENTIDAD: Record<string, string> = { pending: "En revisión", approved: "Verificada", rejected: "Rechazada" };

export default function Perfil({ user }: { user: Usuario }) {
  const { getClient } = usePollar();
  const [ocupado, setOcupado] = useState<"" | "fondeo">("");
  const [aviso, setAviso] = useState<{ tipo: "error" | "success"; t: string } | null>(null);

  async function hacer(que: "fondeo", fn: () => Promise<void>) {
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
    <>
      <Encabezado titulo="Perfil" detalle="Tus datos y el estado de tu cuenta." />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="nb-card p-8">
          <h2 className="break-words font-display text-2xl font-bold text-ink">{user.fullName || `@${user.handle}`}</h2>
          <p className="mt-1 break-all text-ink/60">@{user.handle}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="font-semibold text-ink">Identidad</dt>
              <dd className="text-right text-ink/70">{IDENTIDAD[user.kycStatus ?? ""] ?? "Se pide solo para usar Crédito"}</dd>
            </div>
            {!!user.email && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="font-semibold text-ink">Correo</dt>
                <dd className="break-all text-right text-ink/70">{user.email}</dd>
              </div>
            )}
          </dl>
          <div className="mt-6 flex">
            <BotonCopiar texto={`@${user.handle}`}>Copiar mi usuario</BotonCopiar>
          </div>
        </section>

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

      </div>
      {aviso && (
        <div className="mt-6">
          <Alerta tipo={aviso.tipo}>{aviso.t}</Alerta>
        </div>
      )}
    </>
  );
}
