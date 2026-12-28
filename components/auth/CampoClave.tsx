"use client";
import { useT } from "@/lib/idioma/idioma";
// Campo de contraseña con botón para ver lo que se escribe.
import { useState, type InputHTMLAttributes } from "react";
import { inputClase } from "@/components/comun/ui";

export default function CampoClave(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className">) {
  const t = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`${inputClase} pr-20`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? t("Ocultar contraseña") : t("Mostrar contraseña")}
        aria-pressed={visible}
        className="absolute inset-y-0 right-1 min-w-16 rounded-full text-sm font-semibold text-brandink"
      >
        {visible ? t("Ocultar") : t("Ver")}
      </button>
    </div>
  );
}
