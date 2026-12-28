import { T } from "@/lib/idioma/idioma";
import Link from "next/link";

export default function CTA() {
  return (
    <section className="bg-white px-4 pb-8 pt-14 text-center sm:px-6 sm:pb-14 sm:pt-24 lg:pt-28">
      <h2 className="text-[clamp(2.375rem,5vw,4.25rem)] font-bold leading-[1.1] tracking-[-0.035em]"><T>Da tu primer paso con PrimerPaso</T></h2>
      <Link href="/registro" className="mt-8 inline-block rounded-full bg-[#111a45] px-8 py-4 font-bold text-white">
        <T>Crear cuenta</T>
      </Link>
      <div className="mx-auto mt-20 max-w-[1000px] space-y-3 text-left text-[13px] leading-relaxed text-[#3d4463]">
        <p><T>PrimerPaso es una versión de prueba. Funciona con dinero de prueba, sin valor real.</T></p>
        <p>
          <T>El préstamo es de hasta el 80% de la garantía apartada. La tasa mostrada es 8% anual sobre saldo, con una comisión de 1% que se descuenta del desembolso. La aprobación normalmente tarda menos de 24 horas.</T>
        </p>
        <p><T>Las personas de las fotografías son imágenes de referencia, no clientes de PrimerPaso.</T></p>
      </div>
    </section>
  );
}
