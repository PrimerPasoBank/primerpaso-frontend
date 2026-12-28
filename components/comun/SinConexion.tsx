"use client";
import { useT } from "@/lib/idioma/idioma";
// Franja fija que aparece sin internet. Se va sola al volver; las pantallas
// que la necesitan recargan con useAlVolverLaConexion.
import { useEnLinea } from "@/lib/comun/conexion";

export default function SinConexion() {
  const t = useT();
  const enLinea = useEnLinea();
  return (
    <div role="status" aria-live="polite">
      {!enLinea && (
        <p className="fixed inset-x-0 top-0 z-30 bg-ink px-4 py-2 text-center text-sm font-semibold text-white">{t("Sin conexión. Revisa tu internet: cuando vuelva, actualizamos todo solo.")}</p>
      )}
    </div>
  );
}
