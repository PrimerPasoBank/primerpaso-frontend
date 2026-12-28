"use client";
import { useT } from "@/lib/idioma/idioma";
// MFA del staff con Supabase (TOTP). La primera vez muestra el QR para
// Google Authenticator, Authy, etc.; después solo pide el código de 6 dígitos.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/comun/cliente";
import { Alerta, Boton, Campo, Spinner, inputClase } from "@/components/comun/ui";
import { Tarjeta } from "@/components/panel/comunes";

type Estado =
  | { fase: "cargando" }
  | { fase: "inscribir"; factorId: string; qr: string; secreto: string }
  | { fase: "verificar"; factorId: string }
  | { fase: "error"; mensaje: string };

export function VerificacionMfa({ obligatoria }: { obligatoria: boolean }) {
  const t = useT();
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ fase: "cargando" });
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [verificando, setVerificando] = useState(false);
  const [listo, setListo] = useState(false);
  const preparacion = useRef<Promise<Estado> | null>(null);

  useEffect(() => {
    preparacion.current ??= api<Estado>("/api/auth/mfa", undefined, "POST").catch((e: Error) => ({
      fase: "error",
      mensaje: e.message,
    }));
    let activo = true;
    void preparacion.current.then((resultado) => {
      if (activo) setEstado(resultado);
    });
    return () => { activo = false; };
  }, []);

  async function verificar(e: React.FormEvent) {
    e.preventDefault();
    if (estado.fase !== "inscribir" && estado.fase !== "verificar") return;
    setError("");
    setVerificando(true);
    try {
      await api("/api/auth/mfa", { factorId: estado.factorId, codigo }, "PUT");
      setListo(true);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo verificar el código.");
    } finally {
      setVerificando(false);
    }
  }

  return (
    <Tarjeta titulo={obligatoria ? t("Verificación en dos pasos") : t("Activar MFA")}>
      {estado.fase === "cargando" && <Spinner className="h-5 w-5" />}
      {estado.fase === "error" && <Alerta tipo="error">{t(estado.mensaje)}</Alerta>}
      {listo && <Alerta tipo="success">{t("MFA verificado en esta sesión.")}</Alerta>}
      {!listo && (estado.fase === "inscribir" || estado.fase === "verificar") && (
        <form onSubmit={verificar} className="space-y-4">
          {estado.fase === "inscribir" ? (
            <>
              <p className="text-sm text-ink/70">
                {obligatoria ? t("Tu cuenta de equipo necesita MFA.") : ""}{t("Escanea este QR con Google Authenticator, Authy o similar y escribe el código que aparece.")}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={estado.qr} alt={t("QR para tu app de autenticación")} className="h-44 w-44 rounded-xl border border-line bg-white p-2" />
              <p className="text-xs text-ink/60">{t("¿No puedes escanear? Clave:")}{" "}<code className="break-all font-mono">{t(estado.secreto)}</code>
              </p>
            </>
          ) : (
            <p className="text-sm text-ink/70">{t("Escribe el código de 6 dígitos de tu app de autenticación.")}</p>
          )}
          <Campo label={t("Código")} htmlFor="mfa">
            <input
              id="mfa"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className={`${inputClase} text-center text-2xl tracking-[0.5em]`}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
              required
            />
          </Campo>
          {error && <Alerta tipo="error">{t(error)}</Alerta>}
          <Boton type="submit" disabled={verificando || codigo.length !== 6}>
            {verificando && <Spinner />}{" "}{t("Verificar")}</Boton>
        </form>
      )}
    </Tarjeta>
  );
}

/** Aviso para el staff cuando el MFA no es obligatorio (testnet). */
export function AvisoMfaTestnet({ configurado, verificadoAhora }: { configurado: boolean; verificadoAhora: boolean }) {
  const t = useT();
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="mb-6 space-y-4">
      <Alerta tipo="info">
        <span className="font-bold">{t("MFA desactivado (solo testnet).")}</span>{" "}
        {verificadoAhora
          ? t("Igual verificaste tu código en esta sesión.")
          : configurado
            ? t("Tu cuenta tiene MFA; puedes verificarlo de forma opcional.")
            : t("En producción el equipo debe usar MFA; aquí puedes activarlo de forma opcional.")}{" "}
        {!verificadoAhora && !abierto && (
          <button type="button" onClick={() => setAbierto(true)} className="font-semibold underline">
            {configurado ? t("Verificar ahora") : t("Activar MFA")}
          </button>
        )}
      </Alerta>
      {abierto && <VerificacionMfa obligatoria={false} />}
    </div>
  );
}
