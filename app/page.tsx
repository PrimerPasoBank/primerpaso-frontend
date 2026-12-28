import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import VidaDeU from "@/components/landing/VidaDeU";
import Niveles from "@/components/landing/Niveles";
import ComoFunciona from "@/components/landing/ComoFunciona";
import Simulador from "@/components/landing/Simulador";
import Roles from "@/components/landing/Roles";
import Productos from "@/components/landing/Productos";
import Beneficios from "@/components/landing/Beneficios";
import FamiliaGarante from "@/components/landing/FamiliaGarante";
import FAQ from "@/components/landing/FAQ";
import CTA from "@/components/landing/CTA";
import Footer from "@/components/landing/Footer";

export default function Home() {
  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <VidaDeU />
        <Niveles />
        <ComoFunciona />
        <Simulador />
        <Roles />
        <Productos />
        <Beneficios />
        <FamiliaGarante />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
