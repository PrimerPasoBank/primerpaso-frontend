import Image from "next/image";

/** Marca de PrimerPaso: la escalera coral y azul con el nombre. `claro` es la versión para fondos oscuros. */
export default function Logo({ className = "", claro = false }: { className?: string; claro?: boolean }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Image
        src={claro ? "/logo-primerpaso-blanco.png" : "/logo-primerpaso.png"}
        alt="PrimerPaso"
        width={720}
        height={122}
        loading="eager"
        className="h-7 w-auto"
      />
    </span>
  );
}
