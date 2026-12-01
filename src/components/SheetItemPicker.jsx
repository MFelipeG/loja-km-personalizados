import React, { useState, useMemo } from 'react';
import { Search, Check, X, Boxes } from 'lucide-react';

const FALLBACK_ITEMS = [
  { row: 12, name: 'Caixas', currentStock: null },
  { row: 13, name: 'Sacolas de Cartao rosa', currentStock: null },
  { row: 14, name: 'Sacos de organza glitter 5un vár cor', currentStock: null },
  { row: 17, name: 'Plástico Laminador', currentStock: null },
  { row: 24, name: 'Insumos', currentStock: null }
];

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export default function SheetItemPicker({ value, onChange, stockItems = [] }) {
  const [query, setQuery] = useState('');

  // Merge live Google Sheets items with fallbacks without duplicates
  const allItems = useMemo(() => {
    const map = new Map();
    if (Array.isArray(stockItems) && stockItems.length > 0) {
      stockItems.forEach((it) => {
        if (it?.name && !map.has(it.name.toLowerCase())) {
          map.set(it.name.toLowerCase(), it);
        }
      });
    } else {
      FALLBACK_ITEMS.forEach((it) => {
        map.set(it.name.toLowerCase(), it);
      });
    }
    return Array.from(map.values());
  }, [stockItems]);

  const filteredItems = useMemo(() => {
    const normQuery = normalizeText(query);
    if (!normQuery) return allItems;
    return allItems.filter((it) => normalizeText(it.name).includes(normQuery));
  }, [allItems, query]);

  return (
    <div className="bg-white rounded-xl border border-atelier-300 p-2.5 space-y-2 shadow-2xs">
      {/* Selected badge */}
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-atelier-50 border border-atelier-200 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Boxes className={`w-3.5 h-3.5 shrink-0 ${value ? 'text-emerald-600' : 'text-atelier-400'}`} />
          {value ? (
            <span className="text-emerald-900 truncate">
              Selecionado: <strong>{value}</strong>
            </span>
          ) : (
            <span className="text-atelier-500">Sem vínculo automático (Opcional)</span>
          )}
        </div>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-[10px] font-bold text-rose-600 hover:text-rose-700 px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 cursor-pointer shrink-0"
            title="Remover vínculo"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Search card input */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-atelier-400 absolute left-2.5 top-2.5 pointer-events-none" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Escreva para procurar na planilha (ex: caixa, sacola, laço...)"
          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-atelier-200 bg-atelier-50/50 focus:bg-white focus:outline-none focus:border-brand"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2 top-2 text-atelier-400 hover:text-atelier-700 cursor-pointer"
            title="Limpar pesquisa"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Scrollable clickable item list */}
      <div className="max-h-36 overflow-y-auto divide-y divide-atelier-100 rounded-lg border border-atelier-100">
        {!query && (
          <button
            type="button"
            onClick={() => onChange('')}
            className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between transition-colors cursor-pointer ${
              !value
                ? 'bg-brand/10 text-brand-dark font-bold'
                : 'hover:bg-atelier-50 text-atelier-500'
            }`}
          >
            <span>-- Sem vínculo automático --</span>
            {!value && <Check className="w-3.5 h-3.5 text-brand shrink-0" />}
          </button>
        )}

        {filteredItems.length === 0 ? (
          <div className="px-3 py-3 text-center text-[11px] text-atelier-400">
            Nenhum item encontrado para "{query}".
          </div>
        ) : (
          filteredItems.map((it) => {
            const isSelected = value === it.name;
            return (
              <button
                key={`${it.row}-${it.name}`}
                type="button"
                onClick={() => onChange(it.name)}
                className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-50 text-emerald-900 font-bold'
                    : 'hover:bg-atelier-50 text-atelier-800'
                }`}
              >
                <span className="truncate">{it.name}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  {it.currentStock !== null && it.currentStock !== undefined && (
                    <span className="text-[10px] text-atelier-500 font-normal">
                      ({it.currentStock} un.)
                    </span>
                  )}
                  {isSelected && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
