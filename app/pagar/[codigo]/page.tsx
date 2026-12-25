// Página pública de un cobro (/pagar/<codigo>): la abre el enlace o el QR.
// El código se lee en el navegador; el armazón se prerenderiza.
import { Suspense } from "react";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import { Spinner } from "@/components/comun/ui";
import PagarCobro from "@/components/cobros/PagarCobro";
import { MARCA } from "@/lib/negocio/marca";

export const metadata = {
  title: `Pagar · ${MARCA}`,
  // Cada cobro es privado entre dos personas: no se indexa.
  robots: { index: false, follow: false },
};

export default function Pagina() {
  return (
    <div className="flex min-h-screen flex-col bg-cream px-4 py-8">
      <Link href="/" className="mx-auto inline-block" aria-label={MARCA}>
        <Logo />
      </Link>
      <div className="flex flex-1 items-center py-10">
        <Suspense
          fallback={
            <div className="mx-auto">
              <Spinner className="h-8 w-8 text-ink/40" />
            </div>
          }
        >
          <PagarCobro />
        </Suspense>
      </div>
    </div>
  );
}
