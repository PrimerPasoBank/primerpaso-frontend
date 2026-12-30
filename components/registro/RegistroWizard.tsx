"use client";
import { useT } from "@/lib/idioma/idioma";
// Registro en tres pasos: abrir la cuenta (correo con código, o Google),
// elegir el @usuario y crear la cuenta de dinero con passkey.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import BotonGoogle from "@/components/auth/BotonGoogle";
import CampoClave from "@/components/auth/CampoClave";
import Turnstile, { CAPTCHA_ACTIVO } from "@/components/auth/Turnstile";
import { Campo, inputClase, Boton, Alerta, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { crearCuentaConPasskey, mensajeDePasskey, passkeyDisponible } from "@/lib/cuenta/passkey";
import { normalizarHandle, sugerirHandle, validarHandle } from "@/lib/cuenta/usuario";
import { ingresarYVolver } from "@/lib/sesion/volver";

type Paso = "cuenta" | "usuario" | "llave";

const ETAPAS: { id: Paso; txt: string }[] = [
  { id: "cuenta", txt: "Tu cuenta" },
  { id: "usuario", txt: "Tu usuario" },
  { id: "llave", txt: "Tu passkey" },
];

type Sesion = { user: { fullName: string | null; pasoPendiente: "usuario" | "llave" | null } | null };

/** `volver`: a dónde ir al terminar (ya validado con rutaDeVuelta), por ejemplo el cobro que se iba a pagar. */
export default function RegistroWizard({ volver }: { volver?: string }) {
  const t = useT();
  const router = useRouter();
  const destino = volver ?? "/app";
  const [paso, setPaso] = useState<Paso>("cuenta");
  const [nombre, setNombre] = useState<string | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);

  // Con sesión, sigue en el paso pendiente; sin pasos pendientes, a la cuenta.
  const retomar = useCallback(
    () =>
      api<Sesion>("/api/auth/me").then(({ user }) => {
        if (!user) throw new Error("No se pudo abrir tu sesión. Intenta de nuevo.");
        setNombre(user.fullName?.trim() || null);
        if (user.pasoPendiente) setPaso(user.pasoPendiente);
        else router.replace(destino);
      }),
    [router, destino],
  );

  useEffect(() => {
    retomar()
      .catch(() => {
        /* sin sesión: empezamos desde el inicio */
      })
      .finally(() => setCargandoInicial(false));
  }, [retomar]);

  if (cargandoInicial) {
    return (
      <div className="grid min-h-screen place-items-center text-ink/50">
        <Spinner className="h-6 w-6 text-ink/40" />
      </div>
    );
  }

  return (
    <div className="tema-oscuro min-h-screen p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-block">
          <Logo claro />
        </Link>
        <Link href={volver ? ingresarYVolver(volver) : "/ingresar"} className="px-3 py-3 font-semibold">{t("Ya tengo cuenta")}</Link>
      </div>
      <div className="mx-auto max-w-[420px] py-6">

        <Stepper etapas={ETAPAS} paso={paso} />
        {volver?.startsWith("/pagar/") && <p className="mt-4 text-center text-sm opacity-80">{t("Al terminar vuelves al cobro para pagarlo.")}</p>}

        <div className="mt-8">
          {paso === "cuenta" && <PasoCuenta onNext={retomar} />}
          {paso === "usuario" && <PasoUsuario nombre={nombre} onNext={() => setPaso("llave")} />}
          {paso === "llave" && <PasoLlave onDone={() => router.replace(destino)} />}
        </div>
      </div>
    </div>
  );
}

function Stepper({ etapas, paso }: { etapas: typeof ETAPAS; paso: Paso }) {
  const t = useT();
  const actual = etapas.findIndex((e) => e.id === paso);
  return (
    <div className="mt-6">
      <p className="mb-2 text-sm text-ink/70 sm:hidden">{t("Paso {0} de {1}:", { 0: actual + 1, 1: etapas.length })}{" "}<strong>{t(etapas[actual]?.txt)}</strong></p>
      <div className="flex items-start gap-2">
      {etapas.map((e, i) => (
        <div key={e.id} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div className={`h-1.5 w-full rounded-full ${i <= actual ? "bg-brand" : "bg-cream"}`} />
          <span className={`hidden text-[11px] font-medium sm:block ${i <= actual ? "text-brandink" : "text-ink/50"}`}>
            {t(e.txt)}
          </span>
        </div>
      ))}
      </div>
    </div>
  );
}

/* -------------------- Cuenta -------------------- */
/** Abre la cuenta con correo y contraseña (se confirma con un código) o con Google. */
function PasoCuenta({ onNext }: { onNext: () => Promise<void> }) {
  const t = useT();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codigoEnviado, setCodigoEnviado] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [intento, setIntento] = useState(0);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      if (!codigoEnviado) {
        await api("/api/auth/register", { fullName, email, password, captchaToken: captcha });
        setCodigoEnviado(true);
      } else {
        await api("/api/auth/verify-email", { email, code });
        await onNext();
      }
    } catch (err) {
      setError((err as Error).message);
      setCaptcha("");
      setIntento((n) => n + 1);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <h1 className="font-display text-2xl font-bold text-ink">{t("Abre tu cuenta")}</h1>
      <p className="text-sm text-ink/60">{t("Toma un minuto. Después eliges tu usuario y creas tu passkey.")}</p>

      {!codigoEnviado ? (
        <>
          <BotonGoogle texto={t("Crear cuenta con Google")} />
          <Campo label={t("Nombre completo")} htmlFor="reg-nombre">
            <input id="reg-nombre" className={inputClase} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
          </Campo>
          <Campo label={t("Correo")} htmlFor="reg-email">
            <input id="reg-email" type="email" className={inputClase} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </Campo>
          <Campo label={t("Contraseña")} htmlFor="reg-password" hint={t("Al menos 8 caracteres.")}>
            <CampoClave
              id="reg-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </Campo>
          {CAPTCHA_ACTIVO && <Turnstile key={intento} onToken={setCaptcha} />}
        </>
      ) : (
        <Campo label={t("Código")} htmlFor="reg-code" hint={t("Te lo enviamos a {0}.", { 0: email })}>
          <input
            id="reg-code"
            className={inputClase}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            required
          />
        </Campo>
      )}

      {error && <Alerta tipo="error">{t(error)}</Alerta>}

      <Boton type="submit" disabled={cargando || (CAPTCHA_ACTIVO && !codigoEnviado && !captcha)} className="w-full">
        {cargando && <Spinner />} {codigoEnviado ? t("Confirmar código") : t("Crear cuenta")}
      </Boton>
      <p className="text-center text-sm text-ink/60">{t("¿Ya tienes cuenta?")}{" "}<Link href="/ingresar" className="font-semibold text-brandink">{t("Ingresa")}</Link>
      </p>
    </form>
  );
}

/* -------------------- Usuario -------------------- */
function PasoUsuario({ nombre, onNext }: { nombre: string | null; onNext: () => void }) {
  const t = useT();
  const [handle, setHandle] = useState(() => sugerirHandle(nombre));
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function continuar(e: React.FormEvent) {
    e.preventDefault();
    const v = validarHandle(handle);
    if (!v.ok) return setError(v.error);
    setError("");
    setCargando(true);
    try {
      await api("/api/cuenta/usuario", { handle: v.handle, fullName: nombre ? undefined : fullName });
      onNext();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={continuar} className="space-y-4">
      <h1 className="text-xl font-bold text-ink">{t("Elige tu usuario")}</h1>
      <p className="text-sm text-ink/60">{t("Con él te envían dinero. No se puede cambiar después.")}</p>

      {!nombre && (
        <Campo label={t("Tu nombre completo")} htmlFor="nombre" hint={t("Lo ve quien te envía dinero, para confirmar que eres tú.")}>
          <input id="nombre" className={inputClase} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
        </Campo>
      )}
      <Campo label={t("Tu usuario")} htmlFor="handle" hint={t("De 3 a 20 letras, números o guion bajo.")} error={t(error)}>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-ink/50" aria-hidden="true">@</span>
          <input
            id="handle"
            className={inputClase}
            value={handle}
            onChange={(e) => setHandle(normalizarHandle(e.target.value))}
            placeholder="ana_rojas"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            required
          />
        </div>
      </Campo>

      <Boton type="submit" disabled={cargando} className="w-full">
        {cargando && <Spinner />}{" "}{t("Continuar")}</Boton>
    </form>
  );
}

/* -------------------- Passkey -------------------- */
/** Crea la cuenta de dinero: una passkey que se aprueba con huella, rostro o PIN. */
function PasoLlave({ onDone }: { onDone: () => void }) {
  const t = useT();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const disponible = typeof window === "undefined" || passkeyDisponible();

  async function crear() {
    setError("");
    setCargando(true);
    try {
      await crearCuentaConPasskey();
      onDone();
    } catch (e) {
      setError(mensajeDePasskey(e));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold text-ink">{t("Crea tu passkey")}</h1>
      <p className="text-sm text-ink/70">{t("Tu cuenta de dinero se protege con una passkey de este equipo: la apruebas con tu huella, tu rostro o tu PIN. No hay contraseñas ni frases que guardar, y se sincroniza con tu cuenta de Google o Apple si cambias de equipo.")}</p>
      {!disponible && <Alerta tipo="error">{t("Este navegador no admite passkeys. Usa Chrome, Edge o Safari actualizados.")}</Alerta>}
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      <Boton onClick={() => void crear()} disabled={cargando || !disponible} className="boton-principal w-full">
        {cargando && <Spinner />} {cargando ? t("Creando tu cuenta…") : t("Crear mi passkey")}
      </Boton>
    </div>
  );
}
