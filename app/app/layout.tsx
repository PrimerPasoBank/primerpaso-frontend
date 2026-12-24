import { Suspense } from "react";
import PollarApp from "@/components/auth/PollarApp";
import Navegacion from "@/components/cuenta/Navegacion";
import { EsqueletoPantalla } from "@/components/cuenta/piezas";

// Área del cliente en la web: barra lateral y contenido ancho. La app del
// celular está en primerpaso-mobile.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <Suspense>
        <Navegacion />
      </Suspense>
      <main className="px-4 py-6 sm:px-8 lg:ml-60 lg:px-10 lg:py-10">
        <div className="mx-auto w-full max-w-6xl">
          <Suspense fallback={<EsqueletoPantalla />}>
            <PollarApp>{children}</PollarApp>
          </Suspense>
        </div>
      </main>
    </div>
  );
}
