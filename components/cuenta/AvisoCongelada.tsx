// Franja de la cuenta congelada: qué puede y qué no puede hacer, sin alarmar
// sobre el dinero (no se mueve).
export default function AvisoCongelada() {
  return (
    <div role="status" className="mb-8 rounded-2xl border border-coral/30 bg-coral/5 px-5 py-4 text-sm text-ink">
      <p className="font-semibold">Tu cuenta está en revisión</p>
      <p className="mt-1 text-ink/70">
        Por ahora no puedes enviar, cobrar ni pedir préstamos. Puedes ver tu saldo, recibir dinero y pagar tus cuotas. Tu dinero sigue
        en tu cuenta. Escríbenos a soporte para resolverlo.
      </p>
    </div>
  );
}
