"use client";

import { useT } from "@/lib/idioma/idioma";
// Lo que la persona tiene que hacer, arriba en el Inicio: una tarjeta por
// tarea, con una sola acción. Los pedidos de dinero tienen la suya
// (PedidosRecibidos) porque se pagan o rechazan ahí mismo.
import Link from "next/link";
import type { Pendientes as TPendientes } from "@/components/cuenta/Inicio";
import { SECCIONES } from "@/lib/negocio/textos";

type Tarea = { id: string; titulo: string; texto: string; accion?: { href: string; txt: string }; tono: "sun" | "brand" };

export function tareasDe(p: Pick<TPendientes, "identidad" | "sinPasskey">): Tarea[] {
  const tareas: Tarea[] = [];
  if (p.sinPasskey) {
    tareas.push({
      id: "passkey",
      titulo: "Protege tu cuenta con una passkey",
      texto: "Con ella apruebas cada envío con tu huella o tu rostro, y nadie más puede mover tu dinero. Toma un minuto.",
      accion: { href: SECCIONES.perfil.href, txt: "Crear mi passkey" },
      tono: "sun",
    });
  }
  if (p.identidad === "rechazada") {
    tareas.push({
      id: "identidad",
      titulo: "Revisa tu identidad",
      texto: "No pudimos verificarla. Mira el motivo y envíala de nuevo para usar Crédito.",
      accion: { href: SECCIONES.credito.href, txt: "Ver qué falta" },
      tono: "sun",
    });
  } else if (p.identidad === "en_revision") {
    tareas.push({
      id: "identidad",
      titulo: "Estamos verificando tu identidad",
      texto: "Normalmente tarda menos de 24 horas. Te avisamos en la campana.",
      tono: "brand",
    });
  }
  return tareas;
}

export default function Pendientes({ pendientes }: { pendientes: Pick<TPendientes, "identidad" | "sinPasskey"> }) {
  const t = useT();
  const tareas = tareasDe(pendientes);
  if (tareas.length === 0) return null;
  return (
    <section aria-label={t("Pendientes")} className="grid gap-3 sm:grid-cols-2">
      {tareas.map((tarea) => (
        <div key={tarea.id} className={`rounded-2xl p-5 text-ink ${tarea.tono === "sun" ? "bg-sun/15" : "bg-brand/10"}`}>
          <p className="font-bold">{t(tarea.titulo)}</p>
          <p className="mt-1 text-sm text-ink/70">{t(tarea.texto)}</p>
          {tarea.accion && (
            <Link href={tarea.accion.href} className="mt-3 inline-flex min-h-11 items-center font-semibold text-brandink underline underline-offset-2">
              {t(tarea.accion.txt)}
            </Link>
          )}
        </div>
      ))}
    </section>
  );
}
