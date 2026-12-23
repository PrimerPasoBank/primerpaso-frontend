import { Suspense } from "react";
import PollarApp from "@/components/auth/PollarApp";
import BarraInferior from "@/components/cuenta/BarraInferior";
import { EsqueletoPantalla } from "@/components/cuenta/piezas";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-cream pb-24">
      <main className="mx-auto w-full max-w-lg px-4 py-5">
        <Suspense fallback={<EsqueletoPantalla />}>
          <PollarApp>{children}</PollarApp>
        </Suspense>
      </main>
      <Suspense>
        <BarraInferior />
      </Suspense>
    </div>
  );
}
