import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";
import Productos from "@/components/landing/Productos";
import ComoFunciona from "@/components/landing/ComoFunciona";
import Beneficios from "@/components/landing/Beneficios";
import Simulador from "@/components/landing/Simulador";
import FAQ from "@/components/landing/FAQ";
import CTA from "@/components/landing/CTA";
import Footer from "@/components/landing/Footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#f7f8fe]">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Productos />
        <Simulador />
        <ComoFunciona />
        <Beneficios />
        <FAQ />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
