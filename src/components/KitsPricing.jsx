import React, { useState } from 'react';
import { Check, Sparkles, Zap, Gift, Plus, Minus, AlertCircle, PartyPopper } from 'lucide-react';

export default function KitsPricing({ kits, onSelectKit }) {
  // Custom quantity state for Card 3 interactive calculator (default: 2)
  const [customUnits, setCustomUnits] = useState(2);

  // Event kit tier state for Card 4 (default: 25 un.)
  const eventTiers = [
    { units: 25, unitPrice: 4.50, total: 112.50, label: '25 un. (4,50 €)' },
    { units: 50, unitPrice: 4.00, total: 200.00, label: '50 un. (4,00 €)' },
    { units: 75, unitPrice: 3.50, total: 262.50, label: '75 un. (3,50 €)' },
    { units: 100, unitPrice: 3.00, total: 300.00, label: '100 un. (3,00 €)' }
  ];
  const [selectedEventTier, setSelectedEventTier] = useState(eventTiers[0]);

  // Dynamic progressive unit pricing calculation:
  // 2 a 24 unidades: 5,50 € cada
  // 25 a 49 unidades: 4,50 € cada
  // 50 a 74 unidades: 4,00 € cada
  // 75 a 99 unidades: 3,50 € cada
  // 100+ unidades: 3,00 € cada
  const getUnitPrice = (units) => {
    if (units >= 100) return 3.00;
    if (units >= 75) return 3.50;
    if (units >= 50) return 4.00;
    if (units >= 25) return 4.50;
    return 5.50;
  };

  const calculateCustomPrice = (units) => {
    const unitPrice = getUnitPrice(units);
    return units * unitPrice;
  };

  const currentUnitPrice = getUnitPrice(customUnits);
  const currentCustomPrice = calculateCustomPrice(customUnits);

  return (
    <section id="kits" className="py-16 md:py-24 bg-atelier-100/60 border-b border-atelier-200/80 w-full max-w-full overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        
        {/* Section Title */}
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand/10 text-brand text-xs font-bold uppercase tracking-wider">
            <Gift className="w-3.5 h-3.5 text-rose-600" />
            <span>Kits & Valores</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-brand-dark">
            Escolha quantas memórias quer trazer para perto
          </h2>
          <p className="text-atelier-600 text-sm sm:text-base">
            Cada peça é montada à mão no nosso ateliê, com cores vivas e brilho que resiste aos anos. Comece com duas fotos especiais ou monte o seu mural completo.
          </p>
        </div>

        {/* 3 Cards Grid: 1 col on mobile, 3 cols on desktop */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch max-w-6xl mx-auto">
          
          {/* Card 1: Pedido Mínimo (2 Bótons) */}
          <div className="relative flex flex-col justify-between rounded-3xl p-6 bg-white border border-atelier-200 shadow-sm hover:shadow-md transition-all">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-xs font-bold bg-atelier-200 text-atelier-800 shadow-xs whitespace-nowrap">
              Pedido Mínimo
            </div>

            <div>
              <div className="text-center pt-3 pb-4 border-b border-atelier-100">
                <h3 className="font-serif text-xl font-bold text-brand-dark">
                  2 Bótons Ímãs
                </h3>
                <p className="text-xs text-atelier-500 mt-1">
                  Os seus 2 momentos favoritos fora do telemóvel
                </p>
              </div>

              {/* Price */}
              <div className="py-6 text-center">
                <span className="text-xs text-atelier-400 line-through block mb-1">
                  De 13,00 €
                </span>
                <div className="flex items-baseline justify-center gap-1 text-brand-dark">
                  <span className="text-4xl font-extrabold tracking-tight">
                    11,00
                  </span>
                  <span className="text-2xl font-bold">€</span>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full inline-block mt-2">
                  5,50 € por unidade
                </span>
              </div>

              {/* Features list */}
              <ul className="space-y-2.5 text-xs text-atelier-700 pb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>2 memórias iguais ou diferentes</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Sem cortar rostos nem detalhes</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Brilho duradouro feito à mão</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Envio rápido pelos CTT para todo o país</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectKit({ id: 'minimo-2', name: 'Pedido Mínimo (2 Bótons)', units: 2, price: 11.00 })}
              className="w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-atelier-100 hover:bg-atelier-200 text-brand-dark border border-atelier-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Escolher os meus 2 momentos</span>
            </button>
          </div>

          {/* Card 2: Quantidade Livre com Preço Progressivo */}
          <div className="relative flex flex-col justify-between rounded-3xl p-6 bg-white border-2 border-brand shadow-tactile ring-4 ring-brand/10 md:-translate-y-2">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full text-xs font-bold bg-brand text-atelier-50 shadow-md whitespace-nowrap flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span>Quantidade Livre</span>
            </div>

            <div>
              <div className="text-center pt-3 pb-4 border-b border-atelier-100">
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-brand-dark">
                  À Sua Medida
                </h3>
                <p className="text-xs text-atelier-500 mt-1">
                  Monte exatamente o número de lembranças que imagina
                </p>
              </div>

              {/* Interactive Quantity Stepper */}
              <div className="py-5 text-center space-y-3">
                <div className="flex items-center justify-center gap-3">
                  <button
                    disabled={customUnits <= 2}
                    onClick={() => setCustomUnits((u) => Math.max(2, u - 1))}
                    className="w-9 h-9 rounded-xl bg-atelier-100 hover:bg-atelier-200 disabled:opacity-40 text-brand-dark flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
                    title="Diminuir unidade"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="font-mono text-3xl font-extrabold text-brand-dark min-w-[3.2rem]">
                    {customUnits}
                  </div>

                  <button
                    onClick={() => setCustomUnits((u) => u + 1)}
                    className="w-9 h-9 rounded-xl bg-atelier-100 hover:bg-atelier-200 text-brand-dark flex items-center justify-center font-bold text-lg transition-colors cursor-pointer"
                    title="Aumentar unidade"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Price Display */}
                <div>
                  <div className="flex items-baseline justify-center gap-1 text-brand-dark">
                    <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-brand">
                      {currentCustomPrice.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-xl sm:text-2xl font-bold text-brand">€</span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full inline-block mt-1">
                    {currentUnitPrice.toFixed(2).replace('.', ',')} € por unidade
                  </span>
                </div>

                {customUnits >= 25 && (
                  <span className="text-[10.5px] font-bold text-brand bg-brand-cream px-2 py-0.5 rounded-full inline-block">
                    ✓ Desconto de quantidade ativado!
                  </span>
                )}
              </div>

              <ul className="space-y-2.5 text-xs text-atelier-700 pb-6">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Envie até {customUnits} fotos diferentes</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Acabamento 5 × 5 cm com brilho duradouro</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Desconto progressivo automático a partir de 25 un.</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectKit({ id: 'personalizado', name: `${customUnits} Bótons Ímãs`, units: customUnits, price: currentCustomPrice })}
              className="w-full py-4 px-3 rounded-xl font-bold text-xs sm:text-sm bg-brand hover:bg-brand-dark text-atelier-50 shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer transform hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>Eternizar {customUnits} memórias ({currentCustomPrice.toFixed(2).replace('.', ',')} €)</span>
            </button>
          </div>

          {/* Card 3: Kit Eventos & Aniversários (mín. 25 un.) */}
          <div className="relative flex flex-col justify-between rounded-3xl p-6 bg-white border border-atelier-200 shadow-sm hover:shadow-md transition-all">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-950 border border-amber-300 shadow-xs whitespace-nowrap flex items-center gap-1">
              <PartyPopper className="w-3.5 h-3.5 text-amber-700" />
              <span>FESTAS & LEMBRANÇAS</span>
            </div>

            <div>
              <div className="text-center pt-3 pb-3 border-b border-atelier-100">
                <h3 className="font-serif text-xl font-bold text-brand-dark">
                  Kit Eventos
                </h3>
                <p className="text-xs text-atelier-500 mt-1">
                  A lembrança que ninguém esquece nem deixa numa gaveta
                </p>
              </div>

              {/* Tabela de Faixas / Patamares Interativa */}
              <div className="py-4 space-y-2">
                <span className="text-[11px] font-bold text-atelier-500 uppercase tracking-wider block text-left">
                  Escolha o Patamar:
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {eventTiers.map((tier) => {
                    const isSelected = selectedEventTier.units === tier.units;
                    return (
                      <button
                        key={tier.units}
                        type="button"
                        onClick={() => setSelectedEventTier(tier)}
                        className={`p-2 rounded-xl text-left border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-brand text-atelier-50 border-brand shadow-xs ring-2 ring-brand/20'
                            : 'bg-atelier-50 hover:bg-atelier-100 text-atelier-800 border-atelier-200'
                        }`}
                      >
                        <div className="font-bold text-xs">{tier.units} un.</div>
                        <div className={`text-[11px] font-semibold ${isSelected ? 'text-amber-200' : 'text-emerald-700'}`}>
                          {tier.unitPrice.toFixed(2).replace('.', ',')} € / un.
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Tier Total Preview */}
                <div className="pt-2 text-center">
                  <div className="flex items-baseline justify-center gap-1 text-brand-dark">
                    <span className="text-3xl font-extrabold tracking-tight">
                      {selectedEventTier.total.toFixed(2).replace('.', ',')}
                    </span>
                    <span className="text-xl font-bold">€</span>
                  </div>
                  <span className="text-[11px] font-medium text-atelier-500">
                    Total para {selectedEventTier.units} lembranças
                  </span>
                </div>
              </div>

              {/* Features list */}
              <ul className="space-y-2 text-xs text-atelier-700 pb-5">
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Casamentos, batizados, aniversários e empresas</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>A mesma foto especial ou várias à escolha</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Desconto automático quanto maior a festa</span>
                </li>
              </ul>
            </div>

            <button
              onClick={() => onSelectKit({
                id: 'kit-eventos',
                name: `Kit Eventos (${selectedEventTier.units} Bótons)`,
                units: selectedEventTier.units,
                price: selectedEventTier.total
              })}
              className="w-full py-3.5 px-3 rounded-xl font-bold text-xs sm:text-sm bg-brand hover:bg-brand-dark text-atelier-50 shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Preparar lembranças do evento ({selectedEventTier.units} un.)</span>
            </button>
          </div>

        </div>

      </div>
    </section>
  );
}
