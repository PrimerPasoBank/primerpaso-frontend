"use client";
import { useT } from "@/lib/idioma/idioma";
// Datos que pide Crédito y no hacen falta para abrir la cuenta: universidad e identidad.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/comun/cliente";
import { Campo, inputClase, Boton, Alerta, Spinner } from "@/components/comun/ui";
import type { Usuario } from "@/lib/sesion/usuario";

/** El paso que falta para usar Crédito; null si no falta ninguno. */
export function pasoCredito(user: Usuario, para: "pedir" | "respaldar"): "universidad" | "identidad" | null {
  if (para === "pedir" && !user.estudiante) return "universidad";
  return user.kycStatus ? null : "identidad";
}

/** Pide solo lo que falta para pedir un crédito o respaldar a alguien. */
export function ActivarCredito({ user, para }: { user: Usuario; para: "pedir" | "respaldar" }) {
  const t = useT();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const paso = pasoCredito(user, para);
  if (!paso) return null;

  if (!abierto) {
    return (
      <Alerta tipo="info">
        <p className="font-bold">{para === "pedir" ? t("Completa tus datos para pedir un crédito") : t("Verifica tu identidad para respaldar a alguien")}</p>
        <p className="mt-1">
          {paso === "universidad"
            ? t("Son dos pasos: tu universidad y una foto de tu carnet. Toma unos 3 minutos.")
            : t("Necesitamos una foto de tu carnet y una selfie. Toma unos 2 minutos.")}
        </p>
        <Boton className="mt-3" onClick={() => setAbierto(true)}>{t("Completar mis datos")}</Boton>
      </Alerta>
    );
  }
  return (
    <section className="nb-card p-5 sm:p-6">
      {paso === "universidad" ? <PasoUniversidad onNext={() => router.refresh()} /> : <PasoKyc onNext={() => router.refresh()} />}
    </section>
  );
}

/* -------------------- Datos universitarios -------------------- */
export function PasoUniversidad({ onNext }: { onNext: () => void }) {
  const t = useT();
  const [form, setForm] = useState({ universityName: "", career: "", studentCode: "", semester: "1" });
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setCargando(true);
    try {
      await api("/api/student-profile", form);
      onNext();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <h1 className="text-xl font-bold text-ink">{t("Tus datos universitarios")}</h1>
      <p className="text-sm text-ink/60">{t("Nos ayudan a evaluar tu solicitud. Son privados: no se publican en la red.")}</p>

      <Campo label={t("Universidad")} htmlFor="uni">
        <input id="uni" className={inputClase} value={form.universityName} onChange={(e) => set("universityName", e.target.value)} placeholder={t("Ej. Universidad Mayor de San Andrés")} required />
      </Campo>
      <Campo label={t("Carrera")} htmlFor="career">
        <input id="career" className={inputClase} value={form.career} onChange={(e) => set("career", e.target.value)} required />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label={t("Código o matrícula (opcional)")} htmlFor="code">
          <input id="code" className={inputClase} value={form.studentCode} onChange={(e) => set("studentCode", e.target.value)} />
        </Campo>
        <Campo label={t("Semestre")} htmlFor="sem">
          <select id="sem" className={inputClase} value={form.semester} onChange={(e) => set("semester", e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{t("{0}º semestre", { 0: n })}</option>
            ))}
          </select>
        </Campo>
      </div>

      {error && <Alerta tipo="error">{t(error)}</Alerta>}

      <Boton type="submit" disabled={cargando} className="w-full">
        {cargando && <Spinner />}{" "}{t("Continuar")}</Boton>
    </form>
  );
}

/* -------------------- KYC (SEP-12) -------------------- */
export function PasoKyc({ onNext, titulo = "Verifica tu identidad" }: { onNext: () => void; titulo?: string }) {
  const t = useT();
  const [form, setForm] = useState({ firstName: "", lastName: "", idNumber: "", birthDate: "" });
  const [carnet, setCarnet] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!carnet || !selfie) return setError("Sube la foto de tu carnet y una selfie");
    setError("");
    setCargando(true);
    try {
      const fd = new FormData();
      for (const [k, v] of Object.entries(form)) fd.append(k, v);
      fd.append("carnet", carnet);
      fd.append("selfie", selfie);
      await api("/api/kyc", fd);
      onNext();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <h1 className="text-xl font-bold text-ink">{t(titulo)}</h1>
      <p className="text-sm text-ink/60">{t("Tus documentos se guardan en un almacenamiento privado y los revisa un operador de PrimerPaso.")}</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo label={t("Nombres")} htmlFor="fn">
          <input id="fn" className={inputClase} value={form.firstName} onChange={(e) => set("firstName", e.target.value)} required />
        </Campo>
        <Campo label={t("Apellidos")} htmlFor="ln">
          <input id="ln" className={inputClase} value={form.lastName} onChange={(e) => set("lastName", e.target.value)} required />
        </Campo>
        <Campo label={t("Carnet de identidad")} htmlFor="ci">
          <input id="ci" className={inputClase} value={form.idNumber} onChange={(e) => set("idNumber", e.target.value)} required />
        </Campo>
        <Campo label={t("Fecha de nacimiento")} htmlFor="bd">
          <input id="bd" type="date" className={inputClase} value={form.birthDate} onChange={(e) => set("birthDate", e.target.value)} required />
        </Campo>
      </div>

      <SubidaArchivo label={t("Foto de tu carnet de identidad")} archivo={carnet} onFile={setCarnet} />
      <SubidaArchivo label={t("Selfie sosteniendo tu carnet")} archivo={selfie} onFile={setSelfie} />

      {error && <Alerta tipo="error">{t(error)}</Alerta>}

      <Boton type="submit" disabled={cargando} className="w-full">
        {cargando && <Spinner />}{" "}{t("Enviar verificación")}</Boton>
    </form>
  );
}

function SubidaArchivo({ label, archivo, onFile }: { label: string; archivo: File | null; onFile: (f: File) => void }) {
  const t = useT();
  // La vista previa se crea al elegir el archivo y se libera al cambiarla.
  const [vista, setVista] = useState<{ de: File; url: string } | null>(null);
  const preview = vista && vista.de === archivo ? vista.url : null;
  useEffect(() => {
    if (vista) return () => URL.revokeObjectURL(vista.url);
  }, [vista]);

  function elegir(f: File) {
    setVista(f.type.startsWith("image/") ? { de: f, url: URL.createObjectURL(f) } : null);
    onFile(f);
  }

  return (
    <Campo label={t(label)}>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-cream px-4 py-3 transition ">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={t("vista previa")} className="h-12 w-12 rounded-lg object-cover" />
        ) : (
          <span className="grid h-12 w-12 place-items-center rounded-lg bg-white text-ink/50">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 16V4m0 0L8 8m4-4l4 4M4 20h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
        <span className="text-sm text-ink/60">
          {archivo ? t("{0} ✓ (toca para cambiar)", { 0: archivo.name }) : t("Toca para subir (JPG, PNG o PDF, máx. 5 MB)")}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && elegir(e.target.files[0])}
        />
      </label>
    </Campo>
  );
}
