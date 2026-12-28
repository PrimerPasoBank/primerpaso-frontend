// Fila de los menús del celular: ícono, título, detalle y flecha.
import Icono from "@/components/comun/Icono";

export const FILA_MENU = "flex min-h-[60px] w-full items-center gap-3.5 rounded-2xl px-3 py-2 text-left text-ink hover:bg-cream focus-visible:outline-2 focus-visible:outline-brand";

export default function FilaMenu({ d, titulo, detalle }: { d: string; titulo: string; detalle?: string }) {
  return (
    <>
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-cream text-brandink">
        <Icono d={d} />
      </span>
      <span className="min-w-0 flex-1 text-base font-bold">
        {titulo}
        {detalle && <span className="mt-0.5 block text-[13px] font-medium text-ink/65">{detalle}</span>}
      </span>
      <span className="text-ink/50">
        <Icono d="M9 5l7 7-7 7" size={18} />
      </span>
    </>
  );
}
