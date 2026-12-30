"use client";
// Confirmación antes de algo que no se deshace (cancelar un cobro, salir de
// una familia). Es un <dialog> nativo con showModal(): atrapa el foco, se
// cierra con Escape y devuelve el foco al botón que lo abrió. El botón que
// confirma dice exactamente qué pasa; el otro deja todo como estaba.
import { useEffect, useRef, useState } from "react";
import { Alerta, Boton, Spinner } from "@/components/comun/ui";
import { useT } from "@/lib/idioma/idioma";

type Props = {
  titulo: string;
  texto: string;
  confirmar: string;
  mantener: string;
  /** Lo que se confirma. Si falla, el error se muestra aquí y el diálogo sigue abierto. */
  onConfirmar: () => Promise<void>;
  onCerrar: () => void;
};

export default function Confirmar({ titulo, texto, confirmar, mantener, onConfirmar, onCerrar }: Props) {
  const t = useT();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);

  async function aceptar() {
    setError("");
    setOcupado(true);
    try {
      await onConfirmar();
      dialogo.current?.close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <dialog
      ref={dialogo}
      onClose={onCerrar}
      aria-labelledby="confirmar-titulo"
      aria-describedby="confirmar-texto"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-6 text-ink backdrop:bg-ink/40"
    >
      <h2 id="confirmar-titulo" className="font-display text-lg font-bold">
        {titulo}
      </h2>
      <p id="confirmar-texto" className="mt-2 text-ink/70">
        {texto}
      </p>
      {error && (
        <div className="mt-4">
          <Alerta tipo="error">{t(error)}</Alerta>
        </div>
      )}
      <div className="mt-6 flex flex-col gap-2">
        <Boton type="button" variant="coral" className="min-h-12 w-full" disabled={ocupado} onClick={() => void aceptar()}>
          {ocupado && <Spinner />} {confirmar}
        </Boton>
        <Boton type="button" variant="ghost" className="min-h-12 w-full" disabled={ocupado} onClick={() => dialogo.current?.close()}>
          {mantener}
        </Boton>
      </div>
    </dialog>
  );
}
