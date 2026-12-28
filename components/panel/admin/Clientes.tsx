"use client";
import { useT } from "@/lib/idioma/idioma";
// Atención a clientes: buscar por @usuario, correo, cuenta, id o nombre; ver
// el detalle y congelar la cuenta ante un reclamo. Descongelar es de un admin.
import { useCallback, useEffect, useState } from "react";
import { Alerta, Boton, Campo, inputClase, Spinner } from "@/components/comun/ui";
import { Dato, Estado, Tarjeta, Vacio, fecha } from "@/components/panel/comunes";
import { api } from "@/lib/comun/cliente";
import { cortarDir } from "@/lib/comun/format";
import { dinero, nombreDeRol, type ClienteEncontrado, type DetalleCliente } from "@/lib/panel/equipo";

export default function Clientes({ esAdmin }: { esAdmin: boolean }) {
  const t = useT();
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<ClienteEncontrado[] | null>(null);
  const [elegido, setElegido] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBuscando(true);
    try {
      const r = await api<{ clientes: ClienteEncontrado[] }>(`/api/admin/clientes?q=${encodeURIComponent(q.trim())}`);
      setLista(r.clientes);
      setElegido(r.clientes.length === 1 ? r.clientes[0].id : null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBuscando(false);
    }
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <Tarjeta titulo={t("Buscar cliente")}>
        <form onSubmit={buscar} className="space-y-3" role="search">
          <Campo label={t("Usuario, correo, cuenta o nombre")} htmlFor="buscar-cliente" hint={t("Ej.: @ana_rojas, ana@correo.com o Rojas")}>
            <input id="buscar-cliente" className={inputClase} value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          </Campo>
          {error && <Alerta tipo="error">{t(error)}</Alerta>}
          <Boton type="submit" className="w-full" disabled={buscando || !q.trim()}>
            {buscando && <Spinner />}{" "}{t("Buscar")}</Boton>
        </form>
        {lista && (
          <div className="mt-5">
            {lista.length === 0 ? (
              <Vacio>{t("No encontramos a nadie con eso.")}</Vacio>
            ) : (
              <ul className="divide-y divide-line">
                {lista.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setElegido(c.id)}
                      aria-current={elegido === c.id}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-2 py-3 text-left hover:bg-cream ${elegido === c.id ? "bg-cream" : ""}`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink">{c.nombre ?? t("Sin nombre")}</span>
                        <span className="block truncate text-xs text-ink/60">{c.handle ? `@${c.handle}` : c.email}</span>
                      </span>
                      {c.congelada ? <Estado status="frozen" /> : c.esEquipo ? <span className="text-xs text-ink/50">{t("Equipo")}</span> : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Tarjeta>

      {elegido ? (
        <Detalle key={elegido} id={elegido} esAdmin={esAdmin} onCambio={(id, congelada) => setLista((l) => l?.map((c) => (c.id === id ? { ...c, congelada } : c)) ?? l)} />
      ) : (
        <Tarjeta>
          <Vacio>{t("Busca y elige un cliente para ver su cuenta.")}</Vacio>
        </Tarjeta>
      )}
    </div>
  );
}

function Detalle({ id, esAdmin, onCambio }: { id: string; esAdmin: boolean; onCambio: (id: string, congelada: boolean) => void }) {
  const t = useT();
  const [d, setD] = useState<DetalleCliente | null>(null);
  const [error, setError] = useState("");

  const recargar = useCallback(
    () => api<{ cliente: DetalleCliente }>(`/api/admin/clientes/${id}`).then((r) => setD(r.cliente), (e: Error) => setError(e.message)),
    [id],
  );
  useEffect(() => {
    void recargar();
  }, [recargar]);

  if (error) return <Tarjeta><Alerta tipo="error">{t(error)}</Alerta></Tarjeta>;
  if (!d) return <Tarjeta><Spinner className="h-6 w-6 text-ink/40" /></Tarjeta>;

  return (
    <div className="space-y-6">
      <Tarjeta>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-2xl font-bold text-ink">{d.nombre ?? t("Sin nombre")}</h2>
            <p className="text-sm text-ink/60">
              {d.handle ? `@${d.handle} · ` : ""}
              {d.email} · {t(nombreDeRol(d.rol))}
            </p>
          </div>
          {d.congelamiento ? <Estado status="frozen" /> : <Estado status="active_account" />}
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          <Dato label={t("Saldo")} valor={d.saldo === null ? t("Sin dato") : dinero(d.saldo)} destacado />
          <Dato label={t("Cuenta")} valor={d.cuenta ? cortarDir(d.cuenta) : t("Sin cuenta")} sub={d.cuentaConPasskey ? t("Con passkey") : d.cuenta ? t("Clásica") : undefined} />
          <Dato label={t("Identidad")} valor={d.kyc ? <Estado status={d.kyc} /> : t("Sin enviar")} />
          <Dato label={t("Préstamos")} valor={t("{0} activos", { 0: d.prestamos.activos })} sub={t("{0} en total", { 0: d.prestamos.total })} />
        </div>
        <p className="mt-4 text-xs text-ink/50">{t("Cliente desde {0}. Esta consulta queda en la auditoría.", { 0: fecha(d.desde) })}</p>
      </Tarjeta>

      {!d.esEquipo && (
        <Congelamiento
          d={d}
          esAdmin={esAdmin}
          onListo={async () => {
            await recargar();
            onCambio(d.id, !d.congelamiento);
          }}
        />
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta titulo={t("Últimos envíos")}>
          {d.envios.length === 0 ? (
            <Vacio>{t("Sin envíos.")}</Vacio>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {d.envios.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{e.sale ? t("Envió") : t("Recibió")} {t(dinero(e.stroops))}</span>
                    <span className="block truncate text-xs text-ink/60">{t(e.nota) ?? fecha(e.fecha)}</span>
                  </span>
                  <Estado status={e.estado} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
        <Tarjeta titulo={t("Últimos cobros")}>
          {d.cobros.length === 0 ? (
            <Vacio>{t("Sin cobros.")}</Vacio>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {d.cobros.map((c) => (
                <li key={c.codigo} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{t(c.concepto)}</span>
                    <span className="block text-xs text-ink/60">{c.stroops === null ? t("Monto libre") : dinero(c.stroops)} · {fecha(c.fecha)}</span>
                  </span>
                  <Estado status={c.estado} />
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>
    </div>
  );
}

function Congelamiento({ d, esAdmin, onListo }: { d: DetalleCliente; esAdmin: boolean; onListo: () => Promise<void> }) {
  const t = useT();
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function hacer(url: string, body?: object) {
    setError("");
    setOcupado(true);
    try {
      await api(url, body ?? {});
      setMotivo("");
      await onListo();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  if (d.congelamiento) {
    return (
      <Tarjeta titulo={t("Cuenta congelada")}>
        <p className="text-sm text-ink/80">{t("Desde {0}", { 0: fecha(d.congelamiento.desde) })}{d.congelamiento.por ? t(", por {0}", { 0: d.congelamiento.por }) : ""}{t(". Motivo:")}{" "}<strong>{t(d.congelamiento.motivo)}</strong>
        </p>
        <p className="mt-2 text-sm text-ink/60">{t("No puede enviar, cobrar, pedir préstamos ni rescatar su garantía. Sí puede recibir y pagar cuotas.")}</p>
        {error && <div className="mt-3"><Alerta tipo="error">{t(error)}</Alerta></div>}
        {esAdmin ? (
          <Boton className="mt-4" variant="secondary" disabled={ocupado} onClick={() => void hacer(`/api/admin/clientes/${d.id}/descongelar`)}>
            {ocupado && <Spinner />}{" "}{t("Descongelar")}</Boton>
        ) : (
          <p className="mt-4 text-sm text-ink/60">{t("Para descongelarla, pídeselo a un admin.")}</p>
        )}
      </Tarjeta>
    );
  }
  return (
    <Tarjeta titulo={t("Congelar la cuenta")}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void hacer(`/api/admin/clientes/${d.id}/congelar`, { motivo });
        }}
      >
        <p className="text-sm text-ink/60">{t("Ante un reclamo o una sospecha de fraude. El cliente recibe un aviso y su dinero no se mueve.")}</p>
        <Campo label={t("Motivo")} htmlFor="motivo-congelar" hint={t("Lo ve el equipo y queda en la auditoría.")}>
          <input id="motivo-congelar" className={inputClase} value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} required />
        </Campo>
        {error && <Alerta tipo="error">{t(error)}</Alerta>}
        <Boton type="submit" variant="coral" disabled={ocupado || motivo.trim().length < 3}>
          {ocupado && <Spinner />}{" "}{t("Congelar cuenta")}</Boton>
      </form>
    </Tarjeta>
  );
}
