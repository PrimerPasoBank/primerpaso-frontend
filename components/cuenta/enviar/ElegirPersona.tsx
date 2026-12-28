"use client";
// Paso 1 de Enviar: a quién. Primero las personas de siempre (recientes) y,
// si es alguien nuevo, su @usuario con sugerencias mientras se escribe.
import { useEffect, useState } from "react";
import { Alerta, Boton, Spinner, inputClase } from "@/components/comun/ui";
import { Avatar } from "@/components/cuenta/piezas";
import { api } from "@/lib/comun/cliente";
import { consultar, enCache } from "@/lib/comun/consulta";
import { normalizarHandle, validarHandle } from "@/lib/cuenta/usuario";
import { useT } from "@/lib/idioma/idioma";

export type Contacto = { handle: string; nombre: string };
const RECIENTES = "/api/pagos/recientes";

/** Sugerencias del backend con una pausa de 250 ms: no se pide una por tecla. */
function useSugerencias(texto: string) {
  const [lista, setLista] = useState<{ para: string; personas: Contacto[] }>({ para: "", personas: [] });
  useEffect(() => {
    if (texto.length < 2) return;
    let vigente = true;
    const t = setTimeout(() => {
      api<{ sugerencias: Contacto[] }>(`/api/usuarios/buscar?prefijo=${encodeURIComponent(texto)}`).then(
        (r) => vigente && setLista({ para: texto, personas: r.sugerencias }),
        () => vigente && setLista({ para: texto, personas: [] }),
      );
    }, 250);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [texto]);
  // Solo se muestran las de lo que está escrito ahora, nunca las de antes.
  return texto.length >= 2 && lista.para === texto ? lista.personas : [];
}

function Fila({ c, onClick }: { c: Contacto; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full min-h-16 items-center gap-3 rounded-2xl px-3 text-left hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand"
    >
      <Avatar nombre={c.nombre} />
      <span className="min-w-0">
        <span className="block truncate font-semibold text-ink">{c.nombre}</span>
        <span className="block truncate text-sm text-ink/60">@{c.handle}</span>
      </span>
    </button>
  );
}

export default function ElegirPersona({ onElegir }: { onElegir: (c: Contacto) => void }) {
  const t = useT();
  const [recientes, setRecientes] = useState<Contacto[] | null>(() => enCache<{ personas: Contacto[] }>(RECIENTES)?.personas ?? null);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);
  const sugerencias = useSugerencias(texto);

  useEffect(() => {
    consultar<{ personas: Contacto[] }>(RECIENTES, { frescoMs: 60_000 }).then(
      (r) => setRecientes(r.personas),
      () => setRecientes([]),
    );
  }, []);

  // Enter con un @usuario completo: se confirma que existe antes de seguir.
  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    const v = validarHandle(texto);
    if (!v.ok) return setError(t("Revisa el usuario: son de 3 a 20 letras, números o guion bajo"));
    setBuscando(true);
    try {
      const { usuario } = await api<{ usuario: Contacto & { esTuyo: boolean } }>(`/api/usuarios/buscar?handle=${v.handle}`);
      if (usuario.esTuyo) throw new Error("Ese es tu propio usuario");
      onElegir({ handle: usuario.handle, nombre: usuario.nombre });
    } catch (err) {
      setError(t((err as Error).message));
    } finally {
      setBuscando(false);
    }
  }

  const filtrados = texto ? (recientes ?? []).filter((c) => c.handle.startsWith(texto) || c.nombre.toLowerCase().includes(texto)) : recientes ?? [];
  const nuevos = sugerencias.filter((s) => !filtrados.some((c) => c.handle === s.handle));

  return (
    <div className="space-y-6">
      <form onSubmit={buscar} className="space-y-3">
        <label htmlFor="handle" className="block font-semibold text-ink">
          {t("¿A quién le envías?")}
        </label>
        <input
          id="handle"
          className={`${inputClase} min-h-12 text-lg`}
          value={texto && `@${texto}`}
          onChange={(e) => {
            setError("");
            setTexto(normalizarHandle(e.target.value));
          }}
          placeholder={t("Busca su @usuario")}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          autoFocus
          aria-describedby="handle-ayuda"
        />
        <p id="handle-ayuda" className="text-sm text-ink/60">
          {t("Escribe las primeras letras y elige. Si no aparece, escribe el usuario completo y presiona Enter.")}
        </p>
        {error && <Alerta tipo="error">{error}</Alerta>}
        {texto.length >= 3 && (
          <Boton type="submit" variant="secondary" className="min-h-11 w-full" disabled={buscando}>
            {buscando && <Spinner />} {t("Buscar @{0}", { 0: texto })}
          </Boton>
        )}
      </form>

      {nuevos.length > 0 && (
        <section aria-label={t("Sugerencias")}>
          <h2 className="mb-2 text-sm font-semibold text-ink/60">{t("Usuarios que empiezan con “{0}”", { 0: texto })}</h2>
          <ul>
            {nuevos.map((c) => (
              <li key={c.handle}>
                <Fila c={c} onClick={() => onElegir(c)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label={t("Recientes")}>
        <h2 className="mb-2 text-sm font-semibold text-ink/60">{t("Recientes")}</h2>
        {recientes === null ? (
          <div className="space-y-2" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/60" />
            ))}
          </div>
        ) : filtrados.length ? (
          <ul>
            {filtrados.map((c) => (
              <li key={c.handle}>
                <Fila c={c} onClick={() => onElegir(c)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink/60">{t(texto ? "Nadie de tus recientes coincide." : "Aquí aparecerán las personas a las que les envíes.")}</p>
        )}
      </section>
    </div>
  );
}
