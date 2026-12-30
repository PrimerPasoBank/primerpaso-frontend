"use client";
import { useT } from "@/lib/idioma/idioma";
// Página de un cobro: la abre quien recibe el enlace o escanea el QR. Sin
// sesión ve quién le cobra y cuánto, e ingresa para pagar; con sesión paga
// con su passkey sin salir de aquí.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { api } from "@/lib/comun/cliente";
import { cierreDeCobro, montoDeCobro, plazoDeCobro, type Cobro } from "@/lib/cobros/cobro";
import { stroopsATexto, textoAStroops } from "@/lib/pagos/montos";
import { pagarConPasskey, useSeguirEnvio, type Envio, type EnvioPreparado } from "@/lib/pagos/pagar";
import { ingresarYVolver, registroYVolver } from "@/lib/sesion/volver";

type Sesion = { id: string; handle: string | null; esStaff: boolean; pasoPendiente: string | null } | null;

export default function PagarCobro() {
  const t = useT();
  const { codigo } = useParams<{ codigo: string }>();
  const [cobro, setCobro] = useState<Cobro | null>(null);
  const [sesion, setSesion] = useState<Sesion | undefined>(undefined);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ cobro: Cobro }>(`/api/cobros/${codigo}`).then((r) => setCobro(r.cobro), (e: Error) => setError(e.message));
    api<{ user: Sesion }>("/api/auth/me").then((r) => setSesion(r.user), () => setSesion(null));
  }, [codigo]);

  if (error) {
    return (
      <Tarjeta>
        <h1 className="font-display text-2xl font-bold text-ink">{t("No encontramos este cobro")}</h1>
        <p className="mt-2 text-ink/70">{t(error)}</p>
      </Tarjeta>
    );
  }
  if (!cobro || sesion === undefined) {
    return (
      <Tarjeta>
        <div role="status">
          <Spinner className="mx-auto h-8 w-8 text-ink/40" />
          <span className="sr-only">{t("Cargando el cobro")}</span>
        </div>
      </Tarjeta>
    );
  }

  const cierre = cierreDeCobro(cobro);
  const plazo = plazoDeCobro(cobro, new Date());
  return (
    <Tarjeta>
      <p className="text-ink/70">
        <strong className="text-ink">{cobro.cobrador.nombre}</strong> <span className="text-ink/50">@{cobro.cobrador.handle}</span>{" "}{t("te cobra")}</p>
      <h1 className="mt-3 break-words font-display text-2xl font-bold text-ink">{t(cobro.concepto)}</h1>
      {cierre ? (
        <Cerrado {...cierre} pagado={cobro.estado === "pagado"} />
      ) : (
        <>
          {cobro.stroops !== null && <p className="mt-4 font-display text-5xl font-bold tabular-nums text-ink">{t(montoDeCobro(cobro))}</p>}
          {plazo && <p className="mt-2 text-sm text-ink/60">{t(plazo)}</p>}
          <div className="mt-8">
            <Accion cobro={cobro} codigo={codigo} sesion={sesion} />
          </div>
        </>
      )}
    </Tarjeta>
  );
}

/** Un cobro que ya no se puede pagar: qué pasó y el siguiente paso, sin botón para pagar. */
function Cerrado({ titulo, texto, pagado }: { titulo: string; texto: string; pagado: boolean }) {
  const t = useT();
  return (
    <div role="status" className="mt-6 rounded-2xl bg-cream p-6">
      <span
        className={`mx-auto grid h-12 w-12 place-items-center rounded-full ${pagado ? "bg-lime/15 text-lime" : "bg-ink/5 text-ink/60"}`}
        aria-hidden="true"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          {pagado ? (
            <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <path d="M12 7v6m0 4h.01M12 3a9 9 0 110 18 9 9 0 010-18z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </span>
      <h2 className="mt-3 font-display text-xl font-bold text-ink">{t(titulo)}</h2>
      <p className="mt-1 text-ink/70">{t(texto)}</p>
    </div>
  );
}

function Tarjeta({ children }: { children: React.ReactNode }) {
  return <main className="nb-card mx-auto w-full max-w-md p-8 text-center sm:p-10">{children}</main>;
}

function Accion({ cobro, codigo, sesion }: { cobro: Cobro; codigo: string; sesion: Sesion }) {
  const t = useT();
  if (!sesion) {
    return (
      <div className="space-y-3">
        <Link
          href={ingresarYVolver(`/pagar/${codigo}`)}
          className="flex min-h-12 items-center justify-center rounded-full bg-brandink px-5 font-semibold text-white hover:opacity-90"
        >{t("Ingresar para pagar")}</Link>
        <section aria-labelledby="sin-cuenta" className="rounded-2xl border border-line p-4 text-left">
          <h2 id="sin-cuenta" className="font-semibold text-ink">
            {t("¿No tienes cuenta?")}
          </h2>
          <p className="mt-1 text-sm text-ink/70">{t("Ábrela gratis con tu correo en un minuto. Al terminar vuelves aquí para pagar.")}</p>
          <Link href={registroYVolver(`/pagar/${codigo}`)} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
            {t("Crear mi cuenta y pagar")}
          </Link>
        </section>
      </div>
    );
  }
  if (sesion.esStaff) return <Alerta>{t("Las cuentas del equipo no pagan cobros. Ingresa con tu cuenta de cliente.")}</Alerta>;
  if (sesion.pasoPendiente) {
    return (
      <Link href={registroYVolver(`/pagar/${codigo}`)} className="flex min-h-12 items-center justify-center rounded-full bg-brandink px-5 font-semibold text-white">{t("Termina de abrir tu cuenta para pagar")}</Link>
    );
  }
  if (sesion.handle === cobro.cobrador.handle) return <Alerta>{t("Este cobro es tuyo. Compártelo con quien te tiene que pagar.")}</Alerta>;
  return <Pagar cobro={cobro} codigo={codigo} />;
}

type Paso = "revisar" | "esperando" | "listo" | "fallo";

function Pagar({ cobro, codigo }: { cobro: Cobro; codigo: string }) {
  const t = useT();
  const [paso, setPaso] = useState<Paso>("revisar");
  const [monto, setMonto] = useState("");
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  // Identifica este pago: reintentar con la misma clave nunca paga dos veces.
  const clave = useRef("");
  useEffect(() => {
    clave.current = crypto.randomUUID();
  }, []);

  function cerrar(e: Envio) {
    setEnvio(e);
    // Un pago que no salió queda cerrado: el siguiente intento es otro pago.
    if (e.estado === "failed") clave.current = crypto.randomUUID();
    setPaso(e.estado === "confirmed" ? "listo" : e.estado === "failed" ? "fallo" : "esperando");
  }
  useSeguirEnvio(paso === "esperando" ? envio?.id : undefined, cerrar);

  const libre = cobro.stroops === null;
  const aPagar = () => (libre ? textoAStroops(monto) : BigInt(cobro.stroops!));

  async function pagar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      aPagar();
    } catch (err) {
      return setError((err as Error).message);
    }
    setOcupado(true);
    try {
      cerrar(
        await pagarConPasskey(() =>
          api<EnvioPreparado>(`/api/cobros/${codigo}/preparar`, { clave: clave.current, monto: libre ? monto : undefined }),
        ),
      );
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  if (paso === "listo") {
    return (
      <div aria-live="polite">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-lime/15 text-lime" aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
            <path d="M5 12l5 5 9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="mt-4 text-xl font-bold text-ink">{t("Pagaste $ {0}", { 0: stroopsATexto(aPagar()) })}</p>
        <p className="mt-1 text-ink/70">a {cobro.cobrador.nombre}</p>
        <div className="mt-6 flex flex-col items-center gap-2">
          {envio?.link && (
            <a href={envio.link} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">{t("Ver comprobante")}</a>
          )}
          <Link href="/app" className="inline-flex min-h-11 items-center font-semibold text-ink/70 hover:text-ink">{t("Ir a mi cuenta")}</Link>
        </div>
      </div>
    );
  }
  if (paso === "esperando") {
    return (
      <div aria-live="polite">
        <Spinner className="mx-auto h-10 w-10 text-brandink" />
        <p className="mt-4 font-semibold text-ink">{t("Estamos confirmando tu pago")}</p>
        <p className="mt-1 text-sm text-ink/70">{t("No lo repitas. Aparecerá en tus movimientos cuando se confirme.")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={pagar} className="space-y-4 text-left">
      {libre && (
        <Campo label={t("¿Cuánto pagas?")} htmlFor="monto-pago" hint={t("Quien te cobra dejó que elijas el monto.")}>
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold text-ink/50" aria-hidden="true">
              $
            </span>
            <input
              id="monto-pago"
              inputMode="decimal"
              autoComplete="off"
              className={`${inputClase} min-h-12 text-lg tabular-nums`}
              value={monto}
              onChange={(e) => {
                setError("");
                setMonto(e.target.value.replace(/[^\d.,]/g, ""));
              }}
              placeholder="0,00"
              required
            />
          </div>
        </Campo>
      )}
      {paso === "fallo" && <Alerta tipo="error">{t("El pago no salió y tu dinero sigue en tu cuenta. Puedes intentarlo de nuevo.")}</Alerta>}
      {error && <Alerta tipo="error">{t(error)}</Alerta>}
      <Boton type="submit" className="min-h-12 w-full" disabled={ocupado || (libre && !monto)}>
        {ocupado && <Spinner />} {ocupado ? t("Pagando…") : libre ? t("Pagar") : t("Pagar {0}", { 0: montoDeCobro(cobro) })}
      </Boton>
      <p className="text-center text-sm text-ink/60">{t("Sin costo. Lo apruebas con tu passkey y no se puede deshacer.")}</p>
    </form>
  );
}
