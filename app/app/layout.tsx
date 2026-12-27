import { Suspense } from "react";
import Navegacion from "@/components/cuenta/Navegacion";
import SinConexion from "@/components/comun/SinConexion";
import { EsqueletoPantalla } from "@/components/cuenta/piezas";

// Área del cliente en la web: barra lateral y contenido ancho. La app del
// celular está en primerpaso-mobile.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream">
      <SinConexion />
      <Suspense>
        <Navegacion />
      </Suspense>
      {/* Abajo deja lugar a la barra inferior de las pantallas angostas. */}
      <main className="px-4 pb-28 pt-6 sm:px-8 lg:ml-60 lg:px-10 lg:py-10">
        <div className="mx-auto w-full max-w-6xl">
          <Suspense fallback={<EsqueletoPantalla />}>
            {children}
          </Suspense>
        </div>
      </main>
    </div>
  );
}
