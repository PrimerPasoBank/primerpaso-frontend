import { T } from "@/lib/idioma/idioma";
import Link from "next/link";
import ConsultarHistorial from "@/components/landing/ConsultarHistorial";
import { ingresarYVolver } from "@/lib/sesion/volver";

const acciones = [
  { nombre: "Enviar", ruta: "/app/enviar", icono: "↗" },
  { nombre: "Recibir", ruta: "/app/recibir", icono: "↙" },
  { nombre: "Cobrar", ruta: "/app/cobrar", icono: "+" },
];

export default function Productos() {
  return (
    <section id="cuenta" className="scroll-mt-20 border-t border-[#dde2f5] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 className="max-w-3xl text-4xl font-bold leading-none tracking-[-0.05em] text-[#0a1030] sm:text-6xl">
          <T>Tu cuenta, todos los días.</T>
        </h2>
        <div className="mt-8 grid gap-4 sm:mt-12 lg:grid-cols-2">
          <article className="grid gap-7 overflow-hidden rounded-[1.75rem] bg-[#2449f0] p-6 text-white sm:grid-cols-[1fr_0.82fr] sm:items-center sm:p-10 lg:col-span-2">
            <div>
              <h3 className="max-w-lg text-3xl font-bold leading-tight tracking-[-0.04em] sm:text-5xl">
                <T>Envía, recibe y cobra en dólares.</T>
              </h3>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#dde2f5] sm:text-lg">
                <T>Envía a un usuario de PrimerPaso, recibe con tu QR o comparte un enlace de cobro. Confirma tus envíos con la passkey de tu dispositivo.</T>
              </p>
            </div>
            <div className="rounded-[1.5rem] bg-[#1c39c9] p-4 sm:p-6">
              <div className="rounded-[1.15rem] bg-[#e8ebfb] p-4 text-[#0a1030] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <p className="text-sm font-semibold"><T>Saldo disponible</T></p>
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-xs font-semibold text-[#454c6b]"><T>Ejemplo</T></span>
                </div>
                <p className="mt-2 text-4xl font-bold tracking-tight">$ 250,00</p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {acciones.map(({ nombre, ruta, icono }) => (
                  <Link
                    key={ruta}
                    href={ingresarYVolver(ruta)}
                    className="flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-xl bg-white/10 px-1 text-sm font-semibold transition hover:bg-white/20"
                  >
                    <span aria-hidden="true" className="text-xl leading-none text-[#ffc2bd]">{icono}</span>
                    <T>{nombre}</T>
                  </Link>
                ))}
              </div>
            </div>
          </article>

          <article className="rounded-[1.75rem] bg-[#e8ebfb] p-6 sm:p-9">
            <h3 className="text-2xl font-bold tracking-tight text-[#0a1030] sm:text-3xl"><T>Organízate en familia</T></h3>
            <p className="mt-3 max-w-md leading-relaxed text-[#454c6b]">
              <T>Invita a tus familiares, envíales dinero y revisa los pedidos que compartan contigo.</T>
            </p>
            <Link
              href={ingresarYVolver("/app/familia")}
              className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#2449f0] px-5 text-sm font-bold text-white transition hover:bg-[#1c39c9]"
            >
              <T>Ir a Familia</T> <span aria-hidden="true">↗</span>
            </Link>
          </article>
          <ConsultarHistorial />
        </div>
      </div>
    </section>
  );
}
