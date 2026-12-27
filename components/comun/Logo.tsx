import Image from "next/image";

/** Marca de PrimerPaso: la escalera coral y azul con el nombre. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center ${className}`}>
      <Image src="/logo-primerpaso.png" alt="PrimerPaso" width={720} height={122} loading="eager" className="h-7 w-auto" />
    </span>
  );
}
