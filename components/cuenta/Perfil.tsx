"use client";
import { useT } from "@/lib/idioma/idioma";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { BotonCopiar, Encabezado } from "@/components/cuenta/piezas";
import { SECCIONES } from "@/lib/negocio/textos";
import { api, ES_TESTNET } from "@/lib/comun/cliente";
import { crearCuentaConPasskey, mensajeDePasskey } from "@/lib/cuenta/passkey";
import type { Usuario } from "@/lib/sesion/usuario";

const IDENTIDAD: Record<string, string> = { pending: "En revisión", approved: "Verificada", rejected: "Rechazada" };

export default function Perfil({ user }: { user: Usuario }) {
  const t = useT();
  const router = useRouter();
  const [ocupado, setOcupado] = useState<"" | "fondeo" | "llave">("");
  // Las cuentas con passkey son contratos (C…). Una G… es la anterior.
  const conPasskey = !!user.wallet?.startsWith("C");
  const [aviso, setAviso] = useState<{ tipo: "error" | "success"; t: string } | null>(null);

  async function hacer(que: "fondeo" | "llave", fn: () => Promise<void>) {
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
      <Encabezado titulo={SECCIONES.perfil.nombre} detalle={t(SECCIONES.perfil.detalle)} />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section aria-labelledby="tus-datos" className="nb-card p-8">
          <p id="tus-datos" className="text-sm font-semibold text-ink/50">{t("Tus datos")}</p>
          <h2 className="mt-1 break-words font-display text-2xl font-bold text-ink">{user.fullName || `@${user.handle}`}</h2>
          <p className="mt-1 break-all text-ink/60">@{user.handle}</p>
          <dl className="mt-6 divide-y divide-line border-y border-line text-sm">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="font-semibold text-ink">{t("Identidad")}</dt>
              <dd className="text-right text-ink/70">{IDENTIDAD[user.kycStatus ?? ""] ?? t("Se pide solo para usar Crédito")}</dd>
            </div>
            {!!user.email && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="font-semibold text-ink">{t("Correo")}</dt>
                <dd className="break-all text-right text-ink/70">{user.email}</dd>
              </div>
            )}
          </dl>
          <div className="mt-6 flex">
            <BotonCopiar texto={`@${user.handle}`}>{t("Copiar mi usuario")}</BotonCopiar>
          </div>
        </section>

        <div className="space-y-6">
          <section className="nb-card p-8">
            <h2 className="font-display text-lg font-bold text-ink">{t("Seguridad")}</h2>
            {conPasskey ? (
              <p className="mt-2 text-sm text-ink/70">{t("Protegida con tu passkey: cada envío lo apruebas con tu huella, tu rostro o el PIN de tu equipo. Nadie más puede mover tu dinero.")}</p>
            ) : (
              <>
                <p className="mt-2 text-sm text-ink/70">{t("Crea tu cuenta con una passkey: la apruebas con tu huella, tu rostro o el PIN de tu equipo. No hay contraseñas ni frases que guardar.")}{user.wallet && t("Tu cuenta anterior queda como estaba.")}
                </p>
                <Boton
                  className="mt-5 min-h-12 w-full sm:w-auto"
                  disabled={!!ocupado}
                  onClick={() =>
                    hacer("llave", async () => {
                      try {
                        await crearCuentaConPasskey();
                      } catch (e) {
                        throw new Error(mensajeDePasskey(e));
                      }
                      setAviso({ tipo: "success", t: "Listo. Tu cuenta está protegida con tu passkey." });
                      router.refresh();
                    })
                  }
                >
                  {ocupado === "llave" && <Spinner />}{" "}{t("Crear mi cuenta con passkey")}</Boton>
              </>
            )}
          </section>

          {ES_TESTNET && conPasskey && (
            <section className="nb-card p-8">
              <h2 className="font-display text-lg font-bold text-ink">{t("Dinero de prueba")}</h2>
              <p className="mt-2 text-sm text-ink/60">{t("Te damos $ 1.500 de prueba, sin valor real, para que pruebes enviar, cobrar y pedir un crédito.")}</p>
              <Boton
                variant="secondary"
                className="mt-5 min-h-12 w-full sm:w-auto"
                disabled={!!ocupado}
                onClick={() =>
                  hacer("fondeo", async () => {
                    await api("/api/faucet", { action: "usdc" });
                    setAviso({ tipo: "success", t: "Listo. Te llegaron $ 1.500 de prueba. Míralos en Inicio." });
                  })
                }
              >
                {ocupado === "fondeo" && <Spinner />}{" "}{t("Conseguir dinero de prueba")}</Boton>
            </section>
          )}

          <section className="nb-card p-8">
            <h2 className="font-display text-lg font-bold text-ink">{SECCIONES.ayuda.nombre}</h2>
            <p className="mt-2 text-sm text-ink/70">{t(SECCIONES.ayuda.detalle)}</p>
            <Link href={SECCIONES.ayuda.href} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">{t("Ir a Ayuda")}</Link>
          </section>
        </div>
      </div>
      {aviso && (
        <div className="mt-6">
          <Alerta tipo={aviso.tipo}>{t(aviso.t)}</Alerta>
        </div>
      )}
    </>
  );
}
