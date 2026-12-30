"use client";
import { registroYVolver } from "@/lib/sesion/volver";
import { useT } from "@/lib/idioma/idioma";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import BotonGoogle from "@/components/auth/BotonGoogle";
import CampoClave from "@/components/auth/CampoClave";
import Turnstile, { CAPTCHA_ACTIVO } from "@/components/auth/Turnstile";
import { Campo, inputClase, Boton, Alerta, Spinner } from "@/components/comun/ui";
import { pedirApi } from "@/lib/comun/url-api";

type Modo = "password" | "codigo";

async function api(url: string, body: unknown) {
  const res = await pedirApi(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "No se pudo ingresar");
  return data;
}

export default function LoginForm({ errorInicial, volver }: { errorInicial?: string; volver?: string }) {
  const router = useRouter();
  const t = useT();
  const [modo, setModo] = useState<Modo>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [error, setError] = useState(errorInicial ?? "");
  const [cargando, setCargando] = useState(false);
  // CAPTCHA (solo si Turnstile está configurado): un token por intento.
  const [captcha, setCaptcha] = useState("");
  const [intento, setIntento] = useState(0);
  const pideCaptcha = CAPTCHA_ACTIVO && (modo === "password" || !codigoEnviado);

  /** Tras abrir sesión: a la página de origen o al panel, o al registro si falta algún paso. */
  async function entrar() {
    const res = await pedirApi("/api/auth/me");
    const { user } = await res.json();
    // Si le falta terminar el registro, va ahí, y al terminar vuelve a donde iba.
    router.replace(user?.pasoPendiente ? (volver ? registroYVolver(volver) : "/registro") : (volver ?? "/panel"));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      if (modo === "password") {
        await api("/api/auth/login", { email, password, captchaToken: captcha });
        await entrar();
      } else if (!codigoEnviado) {
        await api("/api/auth/code", { email, captchaToken: captcha });
        setCodigoEnviado(true);
      } else {
        await api("/api/auth/verify-email", { email, code });
        await entrar();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
      setCaptcha("");
      setIntento((n) => n + 1);
    }
  }

  function cambiarModo(m: Modo) {
    setModo(m);
    setError("");
    setCodigoEnviado(false);
    setCode("");
  }

  return (
    <main className="tema-oscuro flex min-h-screen flex-col p-6">
        <Link href="/" className="inline-block self-start">
        <Logo claro />
      </Link>
      <div className="flex flex-1 flex-wrap items-center justify-center gap-20 py-8">
        <form onSubmit={enviar} className="w-full max-w-sm space-y-4">
          <h1 className="text-[26px] font-bold text-ink">{t("Bienvenido de nuevo")}</h1>

          <BotonGoogle />

          <Campo label={t("Correo")} htmlFor="email">
            <input id="email" type="email" autoComplete="email" placeholder={t("tu@correo.com")} className={inputClase} value={email} onChange={(e) => setEmail(e.target.value)} required disabled={codigoEnviado} />
          </Campo>

          {modo === "password" && (
            <Campo label={t("Contraseña")} htmlFor="password">
              <CampoClave id="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Campo>
          )}

          {modo === "codigo" && codigoEnviado && (
            <>
              <Alerta tipo="success">{t("Te enviamos un código a {email}.", { email })}</Alerta>
              <Campo label={t("Código")} htmlFor="code">
                <input
                  id="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  className={`${inputClase} text-center text-2xl tracking-[0.5em]`}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </Campo>
            </>
          )}

          {pideCaptcha && <Turnstile key={intento} onToken={setCaptcha} />}

          {error && <Alerta tipo="error">{t(error)}</Alerta>}

          <Boton type="submit" disabled={cargando || (pideCaptcha && !captcha)} className="w-full">
            {cargando && <Spinner />}{" "}
            {t(modo === "password" ? "Ingresar" : codigoEnviado ? "Verificar e ingresar" : "Enviarme un código")}
          </Boton>
          <button
            type="button"
            onClick={() => cambiarModo(modo === "password" ? "codigo" : "password")}
            className="min-h-11 w-full text-sm font-semibold text-brandink"
          >
            {t(modo === "password" ? "Entrar sin contraseña, con un código a mi correo" : "Entrar con mi contraseña")}
          </button>
          <p className="text-center text-sm text-ink/60">
            {t("¿No tienes cuenta?")}{" "}
            <Link href="/registro" className="font-semibold text-brandink">
              {t("Crear cuenta")}
            </Link>
          </p>
        </form>
        <aside className="hidden w-80 overflow-hidden rounded-[1.75rem] bg-white text-[#0a1030] lg:block">
          <Image src="/landing/universidad.jpg" alt={t("Estudiante sonriente frente a su universidad")} width={1200} height={1800} sizes="320px" className="h-[360px] w-full object-cover object-[50%_30%]" />
          <div className="p-5 text-center">
            <p className="font-display text-xl font-bold">{t("Tu avance te espera")}</p>
            <p className="mt-2 text-sm text-[#565d7a]">{t("Revisa tus cuotas y la garantía que ya liberaste.")}</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
