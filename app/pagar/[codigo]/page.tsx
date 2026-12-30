// Página pública de un cobro (/pagar/<codigo>): la abre el enlace o el QR.
// El código se lee en el navegador; el armazón (logo e indicador de carga) se
// prerenderiza. Los metadatos (la vista previa en WhatsApp) se arman en el
// servidor con el código de cada pedido.
import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import Logo from "@/components/comun/Logo";
import { Spinner } from "@/components/comun/ui";
import PagarCobro from "@/components/cobros/PagarCobro";
import { MARCA } from "@/lib/negocio/marca";
import { metadatosDeCobro } from "@/lib/cobros/vista-previa";
import { cobroParaVistaPrevia } from "@/lib/cobros/vista-previa-servidor";

type Props = { params: Promise<{ codigo: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadatosDeCobro(await cobroParaVistaPrevia((await params).codigo));
}

// Los metadatos dependen del pedido: este marcador le dice a Next que lo que
// está dentro del Suspense se arma al pedir la página, a propósito.
async function AlPedir({ children }: { children: React.ReactNode }) {
  await connection();
  return children;
}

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
          <AlPedir>
            <PagarCobro />
          </AlPedir>
        </Suspense>
      </div>
    </div>
  );
}
