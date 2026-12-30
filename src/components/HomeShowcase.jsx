import React from 'react';
import { Coffee, Briefcase, Home, Gift, Sparkles } from 'lucide-react';

export default function HomeShowcase() {
  const spots = [
    {
      icon: Coffee,
      iconBg: 'bg-amber-100/80 text-amber-800',
      place: 'No frigorífico da cozinha',
      headline: 'Aquele cantinho que faz você sorrir logo de manhã',
      text: 'Enquanto tira o primeiro café do dia, revive as férias, os abraços e os momentos que realmente importam.'
    },
    {
      icon: Briefcase,
      iconBg: 'bg-brand-cream text-brand',
      place: 'No quadro magnético do escritório',
      headline: 'Uma pausa boa no meio do trabalho',
      text: 'Entre e-mails e reuniões, olhar para quem ama deixa o dia bem mais leve — e o seu espaço fica mesmo fixe.'
    },
    {
      icon: Home,
      iconBg: 'bg-emerald-100/80 text-emerald-800',
      place: 'No quarto ou mural metálico',
      headline: 'A sua história à vista, não presa numa pasta',
      text: 'Os primeiros passos dos miúdos, o seu patudo ou aquela viagem inesquecível sempre por perto.'
    },
    {
      icon: Gift,
      iconBg: 'bg-rose-100/80 text-rose-700',
      place: 'Para pais, avós ou cara-metade',
      headline: 'Um mimo pequeno nas mãos, gigante no coração',
      text: 'Daquele tipo de presente que emociona ao abrir e nunca acaba esquecido no fundo de uma gaveta.'
    }
  ];

  return (
    <section className="py-14 md:py-20 bg-white border-b border-atelier-200/70 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-cream text-brand text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-brand" />
            <span>Como Fica na Sua Casa</span>
          </div>
          <h2 className="font-serif text-2xl sm:text-4xl font-bold text-brand-dark">
            Onde as suas memórias ganham vida todos os dias
          </h2>
          <p className="text-atelier-600 text-sm sm:text-base">
            Pequenos quadrados de 5 × 5 cm que transformam qualquer cantinho num lugar mais seu.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {spots.map((spot, idx) => {
            const Icon = spot.icon;
            return (
              <div
                key={idx}
                className="rounded-3xl p-5 sm:p-6 bg-atelier-50/70 border border-atelier-200/80 hover:border-brand/30 hover:bg-white hover:shadow-sm transition-all space-y-3"
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${spot.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand block">
                  {spot.place}
                </span>
                <h3 className="font-serif text-base sm:text-lg font-bold text-brand-dark leading-snug">
                  {spot.headline}
                </h3>
                <p className="text-xs text-atelier-600 leading-relaxed">
                  {spot.text}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
