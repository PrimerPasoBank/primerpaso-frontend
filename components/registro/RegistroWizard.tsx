"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { usePollar } from "@pollar/react";
import Logo from "@/components/comun/Logo";
import { Campo, inputClase, Boton, Alerta, Spinner } from "@/components/comun/ui";
import { api, fondearPrueba, type PasoFondeo as PasoDelFondeo } from "@/lib/comun/cliente";
import { normalizarHandle, sugerirHandle, validarHandle } from "@/lib/cuenta/usuario";

type Paso = "cuenta" | "usuario" | "fondeo";

const ETAPAS: { id: Paso; txt: string }[] = [
  { id: "cuenta", txt: "Entrar" },
  { id: "usuario", txt: "Tu usuario" },
  { id: "fondeo", txt: "Dinero de prueba" },
];

type Sesion = { user: { fullName: string | null; pasoPendiente: "cuenta" | "usuario" | null } | null };

export default function RegistroWizard() {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>("cuenta");
  const [nombre, setNombre] = useState<string | null>(null);
  const [cargandoInicial, setCargandoInicial] = useState(true);

  // Con sesión, sigue en el paso pendiente; sin pasos pendientes, al panel.
  const retomar = useCallback(
    () =>
      api<Sesion>("/api/auth/me").then(({ user }) => {
        if (!user) throw new Error("No se pudo abrir tu sesión. Intenta de nuevo.");
        setNombre(user.fullName?.trim() || null);
        if (user.pasoPendiente) setPaso(user.pasoPendiente);
        else router.replace("/app");
      }),
    [router],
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
    <div className="min-h-screen bg-gradient-to-b from-teal-50/60 to-white px-4 py-8">
      <div className="mx-auto max-w-xl">
        <Link href="/" className="inline-block">
          <Logo />
        </Link>

        <Stepper etapas={ETAPAS} paso={paso} />

        <div className="mt-6 rounded-3xl bg-white p-6 nb-shadow sm:p-8">
          {paso === "cuenta" && <PasoCuenta onNext={retomar} />}
          {paso === "usuario" && <PasoUsuario nombre={nombre} onNext={() => setPaso("fondeo")} />}
          {paso === "fondeo" && <PasoFondeo onDone={() => router.replace("/app")} />}
        </div>
      </div>
    </div>
  );
}

function Stepper({ etapas, paso }: { etapas: typeof ETAPAS; paso: Paso }) {
  const actual = etapas.findIndex((e) => e.id === paso);
  return (
    <div className="mt-6">
      <p className="mb-2 text-sm text-ink/70 sm:hidden">Paso {actual + 1} de {etapas.length}: <strong>{etapas[actual]?.txt}</strong></p>
      <div className="flex items-start gap-2">
      {etapas.map((e, i) => (
        <div key={e.id} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <div className={`h-1.5 w-full rounded-full ${i <= actual ? "bg-brand" : "bg-ink/15"}`} />
          <span className={`hidden text-[11px] font-medium sm:block ${i <= actual ? "text-brandink" : "text-ink/50"}`}>
            {e.txt}
          </span>
        </div>
      ))}
      </div>
    </div>
  );
}

/* -------------------- Cuenta -------------------- */
/**
 * Login social con Pollar: crea la wallet automáticamente y, apenas está
 * lista, la vincula con un challenge SEP-10 (lo firma Pollar). Esa misma
 * verificación abre la sesión — es registro e ingreso a la vez, según si la
 * wallet ya existía.
 */
function PasoCuenta({ onNext }: { onNext: () => Promise<void> }) {
  const { isAuthenticated, verified, wallet, hasWallet, createWallet, login, getClient } = usePollar();
  const [error, setError] = useState("");
  const vinculando = useRef(false);

  useEffect(() => {
    if (!isAuthenticated || !verified || vinculando.current) return;

    (async () => {
      try {
        let w = wallet;
        if (!w && !hasWallet) w = await createWallet();
        if (!w) return; // la wallet todavía se está creando

        vinculando.current = true;
        setError("");

        const { challenge, home_domain } = await api<{ challenge: string; home_domain: string }>(`/api/sep10/challenge?account=${w.address}`);
        const firma = await getClient().stellar.sep10.sign({
          challengeXdr: challenge,
          homeDomains: home_domain,
          webAuthDomain: home_domain,
        });
        if (firma.status !== "signed") throw new Error("No se pudo firmar con tu wallet");

        const perfil = getClient().getUserProfile();
        const fullName = perfil ? `${perfil.first_name} ${perfil.last_name}`.trim() : undefined;
        await api("/api/sep10/token", { signedXdr: firma.signedXdr, fullName: fullName || undefined });
        await onNext();
      } catch (err) {
        setError((err as Error).message);
        vinculando.current = false;
      }
    })();
  }, [isAuthenticated, verified, wallet, hasWallet, createWallet, getClient, onNext]);

  function entrar() {
    if (!process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY) {
      return setError("El ingreso con Google todavía no está disponible. Estamos terminando de configurarlo.");
    }
    login({ provider: "google" });
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-ink">Entra a PrimerPaso</h1>
      <p className="text-sm text-ink/60">
        Inicia sesión con Google: te creamos una wallet automáticamente, sin instalar nada ni guardar contraseñas.
      </p>

      {isAuthenticated && (
        <p className="flex items-center gap-2 text-sm text-ink/70">
          <Spinner className="h-4 w-4" /> Preparando tu wallet…
        </p>
      )}

      {error && <Alerta tipo="error">{error}</Alerta>}

      {!isAuthenticated && (
        <Boton onClick={entrar} className="w-full">
          Continuar con Google
        </Boton>
      )}
    </div>
  );
}

/* -------------------- Usuario -------------------- */
function PasoUsuario({ nombre, onNext }: { nombre: string | null; onNext: () => void }) {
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
      <h1 className="text-xl font-bold text-ink">Elige tu usuario</h1>
      <p className="text-sm text-ink/60">Con él te envían dinero. No se puede cambiar después.</p>

      {!nombre && (
        <Campo label="Tu nombre completo" htmlFor="nombre" hint="Lo ve quien te envía dinero, para confirmar que eres tú.">
          <input id="nombre" className={inputClase} value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
        </Campo>
      )}
      <Campo label="Tu usuario" htmlFor="handle" hint="De 3 a 20 letras, números o guion bajo." error={error}>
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
        {cargando && <Spinner />} Continuar
      </Boton>
    </form>
  );
}

/* -------------------- Fondeo en Testnet -------------------- */
type EstadoFondeo = "pendiente" | "haciendo" | "ok" | "error";

function PasoFondeo({ onDone }: { onDone: () => void }) {
  const { getClient } = usePollar();
  const [xlm, setXlm] = useState<EstadoFondeo>("pendiente");
  const [trust, setTrust] = useState<EstadoFondeo>("pendiente");
  const [usdc, setUsdc] = useState<EstadoFondeo>("pendiente");
  const [error, setError] = useState("");

  async function fondear() {
    setError("");
    const setters: Record<PasoDelFondeo, (e: EstadoFondeo) => void> = { xlm: setXlm, trust: setTrust, usdc: setUsdc };
    try {
      await fondearPrueba(getClient(), (paso, estado) => setters[paso](estado));
    } catch (err) {
      setError((err as Error).message);
      setXlm((s) => (s === "haciendo" ? "error" : s));
      setTrust((s) => (s === "haciendo" ? "error" : s));
      setUsdc((s) => (s === "haciendo" ? "error" : s));
    }
  }

  const ocupado = [xlm, trust, usdc].includes("haciendo");

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-ink">Consigue dinero de prueba</h1>
      <p className="text-sm text-ink/60">
        Estamos en una red de pruebas: este dinero no tiene valor real. Estos tres pasos dejan tu cuenta lista para
        recibir y pagar en dólares digitales (USDC).
      </p>

      <ul className="space-y-2">
        <ItemFondeo estado={xlm} texto="Activar tu cuenta en la red" />
        <ItemFondeo estado={trust} texto="Habilitar USDC en tu wallet (te pedirá aprobar)" />
        <ItemFondeo estado={usdc} texto="Recibir 1.500 USDC de prueba" />
      </ul>

      {error && <Alerta tipo="error">{error}</Alerta>}

      <div className="flex gap-2">
        <Boton onClick={fondear} variant="secondary" className="flex-1" disabled={ocupado}>
          {ocupado && <Spinner />} {xlm === "pendiente" ? "Conseguir dinero de prueba" : "Reintentar"}
        </Boton>
        <Boton onClick={onDone} className="flex-1">
          Ir a mi cuenta
        </Boton>
      </div>
    </div>
  );
}

function ItemFondeo({ estado, texto }: { estado: EstadoFondeo; texto: string }) {
  const iconos = {
    pendiente: <span className="h-4 w-4 rounded-full border border-line" />,
    haciendo: <Spinner className="h-4 w-4 text-ink/50" />,
    ok: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-emerald-500">
        <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    error: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-amber-500">
        <path d="M12 8v5m0 3h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  };
  return (
    <li className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink/80">
      {iconos[estado]}
      {texto}
    </li>
  );
}
