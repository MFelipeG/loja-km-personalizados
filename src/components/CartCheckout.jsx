import React, { useState, useEffect } from 'react';
import {
  X,
  ShoppingBag,
  Truck,
  CheckCircle,
  Copy,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  MapPin,
  Phone,
  Mail,
  User,
  ArrowRight,
  Gift,
  Printer,
  Download,
  AlertCircle,
  ZoomIn,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { saveOrderCode, clearDraftPhotos } from '../utils/storage';
import { ADDON_CATEGORIES, normalizeAddonCategory, getAddonCategoryLabel } from '../utils/addonCategories';
import { apiUrl, resolveAssetUrl } from '../utils/api';
import PaymentBadges from './PaymentBadges';

export default function CartCheckout({
  isOpen,
  onClose,
  items,
  targetKit,
  settings,
  onOpenTerms
}) {
  if (!isOpen) return null;

  // Form states (Portugal)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [postalCode, setPostalCode] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [concelho, setConcelho] = useState('');
  const [district, setDistrict] = useState('');
  const [complement, setComplement] = useState('');

  // Shipping selection (CTT Portugal from Google Sheets)
  const shippingMethods = settings?.shippingMethods || [
    { id: 'ctt-verde', name: 'CTT Correio Verde (Almofadada)', fee: 2.70, days: 2, desc: 'Económico e rápido para todo o país' },
    { id: 'ctt-registado', name: 'CTT Correio Registado (Com Rastreio)', fee: 3.20, days: 1, desc: 'Entrega segura em mão com rastreio oficial' },
    { id: 'inpost-locker', name: 'InPost (Cacifo Automático 24h)', fee: 3.85, days: 3, desc: 'Levantamento no cacifo mais próximo' },
    { id: 'levantamento-local', name: 'Levantamento em Mãos', fee: 0.00, days: 1, desc: 'Grátis - A combinar pelo WhatsApp' }
  ];

  const [selectedMethodId, setSelectedMethodId] = useState(shippingMethods[0]?.id || 'ctt-verde');

  // Addons / Embalagens Especiais & Decorações
  const filterAvailableAddons = (list) =>
    (Array.isArray(list) ? list : []).filter(
      (a) => a.active !== false && (typeof a.stockQuantity !== 'number' || a.stockQuantity > 0)
    );

  const [addons, setAddons] = useState(() => {
    if (Array.isArray(settings?.addons) && settings.addons.length > 0) {
      return filterAvailableAddons(settings.addons);
    }
    try {
      const cached = localStorage.getItem('km_public_addons_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return filterAvailableAddons(parsed);
      }
    } catch {}
    return [];
  });
  const [selectedAddonQtys, setSelectedAddonQtys] = useState({});
  const [zoomedAddon, setZoomedAddon] = useState(null);

  const setAddonQty = (addon, nextQty) => {
    const maxStock = typeof addon.stockQuantity === 'number' ? addon.stockQuantity : 999;
    const clamped = Math.max(0, Math.min(maxStock, Math.floor(Number(nextQty) || 0)));
    setSelectedAddonQtys((prev) => {
      const updated = { ...prev };
      if (clamped <= 0) {
        delete updated[addon.id];
      } else {
        updated[addon.id] = clamped;
      }
      return updated;
    });
  };

  const toggleAddon = (addon) => {
    const currentQty = selectedAddonQtys[addon.id] || 0;
    setAddonQty(addon, currentQty > 0 ? 0 : 1);
  };

  const refreshAvailableAddons = () => {
    fetch(apiUrl('/api/addons'))
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          const clean = filterAvailableAddons(data);
          setAddons(clean);
          try { localStorage.setItem('km_public_addons_cache', JSON.stringify(clean)); } catch {}
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    refreshAvailableAddons();
  }, []);

  // Order submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [copied, setCopied] = useState(false);

  // Compute pricing in Euro (€) with progressive and combo rules
  const count = items.length;

  // Pricing rules:
  // - Minimum 2 units = 11,00 € (5,50 € / un)
  // - Kit Inauguração (5+1 Grátis = 6 un): 25,00 € (Limite de 1 combo por cliente/pedido)
  // - Progressive Tiers:
  //   2 a 24 un: 5,50 € cada
  //   25 a 49 un: 4,50 € cada (ex: 25 un = 112,50 €)
  //   50 a 74 un: 4,00 € cada (ex: 50 un = 200,00 €)
  //   75 a 99 un: 3,50 € cada (ex: 75 un = 262,50 €)
  //   100+ un: 3,00 € cada (ex: 100 un = 300,00 €)
  let subtotal = 11.00;
  let matchedKitName = `${count} Bótons Ímãs`;
  let isPromoApplied = false;
  let hasPromoExceeded = false;

  const isPromoTarget = targetKit?.id === 'promo-inauguracao' || (count >= 5 && count <= 6);

  if (isPromoTarget) {
    if (count <= 6) {
      subtotal = 25.00;
      matchedKitName = 'Kit Inauguração (5 + 1 Grátis)';
      isPromoApplied = true;
    } else {
      // 1 promo combo (6 units for 25€) + additional units at standard/progressive pricing
      const extra = count - 6;
      let extraPrice = 0;
      if (extra < 25) {
        extraPrice = extra * 5.50;
      } else if (extra < 50) {
        extraPrice = extra * 4.50;
      } else if (extra < 75) {
        extraPrice = extra * 4.00;
      } else if (extra < 100) {
        extraPrice = extra * 3.50;
      } else {
        extraPrice = extra * 3.00;
      }
      subtotal = 25.00 + extraPrice;
      matchedKitName = `Kit Inauguração (6 un.) + ${extra} Adicionais`;
      isPromoApplied = true;
      hasPromoExceeded = true;
    }
  } else {
    // Normal / Progressive Tiers
    if (count <= 2) {
      subtotal = 11.00;
      matchedKitName = 'Pedido Mínimo (2 Bótons)';
    } else if (count < 25) {
      subtotal = count * 5.50;
      matchedKitName = `${count} Bótons Ímãs (5,50 €/un)`;
    } else if (count < 50) {
      subtotal = count * 4.50;
      matchedKitName = `Kit Eventos (${count} un. • 4,50 €/un)`;
    } else if (count < 75) {
      subtotal = count * 4.00;
      matchedKitName = `Kit Eventos (${count} un. • 4,00 €/un)`;
    } else if (count < 100) {
      subtotal = count * 3.50;
      matchedKitName = `Kit Eventos (${count} un. • 3,50 €/un)`;
    } else {
      subtotal = count * 3.00;
      matchedKitName = `Kit Eventos (${count} un. • 3,00 €/un)`;
    }
  }

  const selectedShipping = shippingMethods.find((m) => m.id === selectedMethodId) || shippingMethods[0];
  const shippingFee = selectedShipping ? selectedShipping.fee : 2.70;
  const selectedAddonsList = addons
    .filter((a) => (selectedAddonQtys[a.id] || 0) > 0)
    .map((a) => ({ ...a, quantity: selectedAddonQtys[a.id] }));
  const addonFee = selectedAddonsList.reduce(
    (sum, a) => sum + (Number(a.price) || 0) * (Number(a.quantity) || 1),
    0
  );
  const grandTotal = subtotal + shippingFee + addonFee;

  // Submit Order and Launch WhatsApp with Welcome Message & #BOT-XXXX
  const handleFinishOrder = async () => {
    if (!customerName.trim()) {
      alert('Por favor, informe o seu nome.');
      return;
    }
    if (!customerPhone.trim()) {
      alert('Por favor, informe o seu contacto telefónico / WhatsApp.');
      return;
    }
    const cleanEmail = customerEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      alert('Por favor, informe um e-mail válido para acompanhar a encomenda e o rastreio.');
      return;
    }
    if (items.length < 2) {
      alert('O pedido mínimo é de 2 bótons ímãs.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: cleanEmail,
        marketingConsent: Boolean(marketingConsent),
        kitId: targetKit?.id || 'personalizado',
        kitName: matchedKitName,
        quantity: items.length,
        subtotal,
        shippingFee,
        shippingType: selectedShipping.name,
        estimatedDays: selectedShipping.days,
        selectedAddons: selectedAddonsList.map((a) => ({
          id: a.id,
          name: a.name,
          category: normalizeAddonCategory(a.category),
          price: Number(a.price) || 0,
          quantity: a.quantity || 1,
          sheetItemName: a.sheetItemName || a.name
        })),
        packaging: selectedAddonsList.length > 0
          ? {
              id: selectedAddonsList.map((a) => a.id).join(','),
              name: selectedAddonsList.map((a) => (a.quantity > 1 ? `${a.quantity}x ${a.name}` : a.name)).join(' + '),
              price: addonFee,
              sheetItemName: selectedAddonsList[0]?.sheetItemName || selectedAddonsList[0]?.name
            }
          : null,
        packagingFee: addonFee,
        currency: '€',
        address: {
          postalCode: postalCode.trim(),
          street: street.trim(),
          number: number.trim(),
          concelho: concelho.trim(),
          district: district.trim(),
          complement: complement.trim()
        },
        items: items.map((it) => ({
          imageUrl: it.src,
          previewUrl: it.previewUrl || it.src,
          zoom: it.zoom || 1,
          panX: it.panX || 0,
          panY: it.panY || 0,
          blur: it.blur || 8,
          width: it.width,
          height: it.height,
          qualityBadge: it.qualityBadge
        }))
      };

      const res = await fetch(apiUrl('/api/orders'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        refreshAvailableAddons();
        throw new Error(errData.error || 'Falha ao registar encomenda no servidor.');
      }

      const data = await res.json();
      const order = data.order;
      setCompletedOrder(order);
      saveOrderCode(order.code);
      clearDraftPhotos();
      refreshAvailableAddons();

      // Trigger celebratory confetti effect
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 }
      });

      // Prepare official WhatsApp message with full order & add-ons details
      const waUrl = buildOrderWhatsAppUrl(order);
      window.open(waUrl, '_blank');
    } catch (err) {
      alert(`Erro ao finalizar encomenda: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildOrderWhatsAppUrl = (order) => {
    const waNumber = (settings?.whatsapp || '351965639401').replace(/\D/g, '');
    const addr = order?.address;
    const fullAddressStr = addr && addr.street
      ? `${addr.street}, ${addr.number || 'S/N'}${addr.complement ? ` (${addr.complement})` : ''} - ${addr.postalCode || ''} ${addr.concelho || ''}${addr.district ? ` (${addr.district})` : ''}`
      : 'A combinar no WhatsApp';

    const orderAddons = Array.isArray(order?.selectedAddons) ? order.selectedAddons : [];
    let packagingInfo = `🎁 *Embalagem:* Caixa Cor de Rosa Padrão (Grátis)\n`;
    if (orderAddons.length > 0) {
      const lines = orderAddons.map((a) => {
        const qty = Math.max(1, Number(a.quantity) || 1);
        const linePrice = (Number(a.price) || 0) * qty;
        return `  • ${qty}x ${a.name} (+${linePrice.toFixed(2).replace('.', ',')} €)`;
      });
      packagingInfo = `🎁 *Itens Adicionais Escolhidos:*\n${lines.join('\n')}\n`;
    } else if (order?.packaging?.name) {
      packagingInfo = `🎁 *Embalagem / Extras:* ${order.packaging.name} (+${Number(order.packaging.price || 0).toFixed(2).replace('.', ',')} €)\n`;
    }

    const msg =
      `Olá KM Personalizados! ✨\n` +
      `Acabei de montar o meu pedido no vosso site!\n\n` +
      `📦 *NÚMERO DO PEDIDO:* ${order.code}\n` +
      `👤 *Nome:* ${order.customerName}\n` +
      `📱 *Contacto:* ${order.customerPhone}\n` +
      (order.customerEmail ? `📧 *E-mail:* ${order.customerEmail}\n` : '') +
      `🖼️ *Quantidade:* ${order.quantity} Bótons Ímãs Quadrados (${order.kitName})\n` +
      `💰 *Subtotal:* ${Number(order.subtotal || 0).toFixed(2).replace('.', ',')} €\n` +
      packagingInfo +
      `🚚 *Envio:* ${order.shippingType} (${Number(order.shippingFee || 0).toFixed(2).replace('.', ',')} €)\n` +
      `💵 *TOTAL A PAGAR:* ${Number(order.total || 0).toFixed(2).replace('.', ',')} €\n\n` +
      `📍 *Morada de Entrega:* ${fullAddressStr}\n\n` +
      `As minhas fotografias já ficaram salvas no site (https://kmpersonalisados.art) com o código ${order.code}! Gostaria de receber os dados para pagamento (MB WAY, Transferência Bancária ou Pix). Muito obrigado! 💖`;

    return `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`;
  };

  const copyCode = () => {
    if (completedOrder) {
      navigator.clipboard.writeText(completedOrder.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-atelier-200 overflow-hidden my-6">
        
        {/* Header */}
        <div className="px-6 py-4 bg-atelier-50 border-b border-atelier-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-brand text-atelier-50 flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-lg text-brand-dark">
                {completedOrder ? 'Encomenda Registada!' : 'A Minha Sacola de Bótons'}
              </h3>
              <p className="text-xs text-atelier-500">
                {completedOrder ? 'Código único gerado' : `${count} itens configurados • Portugal (€)`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-atelier-400 hover:text-atelier-700 hover:bg-atelier-200/60 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          
          {completedOrder ? (
            /* =================== COMPLETED ORDER VIEW =================== */
            <div className="text-center space-y-6 py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto ring-8 ring-emerald-50">
                <CheckCircle className="w-9 h-9" />
              </div>

              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  Fotos Salvas em Alta Resolução
                </span>
                <h3 className="font-serif text-2xl font-bold text-brand-dark">
                  A sua Encomenda foi Registada!
                </h3>
                <p className="text-xs sm:text-sm text-atelier-600 max-w-md mx-auto">
                  Guarde o seu código exclusivo. Ele já está vinculado às suas fotos no ateliê da KM Personalizados:
                </p>
              </div>

              {/* Unique Code Badge with Copy button */}
              <div className="bg-atelier-100 rounded-2xl p-4 border border-atelier-300 max-w-md mx-auto flex items-center justify-between gap-4">
                <div className="text-left">
                  <span className="text-[11px] font-semibold text-atelier-500 uppercase block">
                    Código da Encomenda
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-brand tracking-wider">
                    {completedOrder.code}
                  </span>
                </div>
                <button
                  onClick={copyCode}
                  className="px-4 py-2 bg-white hover:bg-atelier-50 text-atelier-800 text-xs font-bold rounded-xl border border-atelier-300 flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Copy className="w-4 h-4 text-brand" />
                  <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>

              {/* Order Quick Summary */}
              <div className="bg-atelier-50 rounded-2xl p-4 text-xs text-atelier-700 max-w-md mx-auto text-left space-y-2 border border-atelier-200">
                <div className="flex justify-between">
                  <span>Itens:</span>
                  <span className="font-semibold">{completedOrder.quantity} Bótons ({completedOrder.kitName})</span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold">{completedOrder.subtotal.toFixed(2).replace('.', ',')} €</span>
                </div>
                {Array.isArray(completedOrder.selectedAddons) && completedOrder.selectedAddons.length > 0 ? (
                  <div className="space-y-1 pt-1 border-t border-atelier-200/70">
                    <span className="text-[11px] font-bold text-brand block">Embalagens & Extras Escolhidos:</span>
                    {completedOrder.selectedAddons.map((a, idx) => {
                      const qty = Math.max(1, Number(a.quantity) || 1);
                      const linePrice = (Number(a.price) || 0) * qty;
                      return (
                        <div key={a.id || idx} className="flex justify-between gap-2 text-brand font-medium">
                          <span>• {qty}× {a.name}</span>
                          <span className="font-semibold whitespace-nowrap">+{linePrice.toFixed(2).replace('.', ',')} €</span>
                        </div>
                      );
                    })}
                  </div>
                ) : completedOrder.packaging && (
                  <div className="flex justify-between text-brand font-medium">
                    <span>Embalagem:</span>
                    <span className="font-semibold">{completedOrder.packaging.name} (+{Number(completedOrder.packaging.price).toFixed(2).replace('.', ',')} €)</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Envio ({completedOrder.shippingType}):</span>
                  <span className="font-semibold">{completedOrder.shippingFee.toFixed(2).replace('.', ',')} €</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-atelier-200 text-sm font-bold text-brand-dark">
                  <span>Total a Pagar:</span>
                  <span className="text-base text-brand">
                    {completedOrder.total.toFixed(2).replace('.', ',')} €
                  </span>
                </div>
              </div>

              {/* WhatsApp Launch Button */}
              <div className="space-y-3 max-w-md mx-auto">
                <a
                  href={buildOrderWhatsAppUrl(completedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-base shadow-tactile flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <span>Abrir Conversa no WhatsApp</span>
                  <ExternalLink className="w-5 h-5" />
                </a>

                <button
                  onClick={onClose}
                  className="w-full py-2.5 text-xs text-atelier-500 hover:text-atelier-800 font-semibold cursor-pointer"
                >
                  Concluir e Fechar Janela
                </button>
              </div>

            </div>
          ) : (
            /* =================== CHECKOUT & FREIGHT FORM =================== */
            <div className="space-y-6">
              
              {/* Items Summary preview */}
              <div className="bg-atelier-50 rounded-2xl p-4 border border-atelier-200 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-brand-dark">
                  <span>{matchedKitName}</span>
                  <span className="text-base text-brand">
                    {subtotal.toFixed(2).replace('.', ',')} €
                  </span>
                </div>
                <p className="text-xs text-atelier-500">
                  {count} bóton(s) ímã quadrado(s) (5 x 5 cm) com acabamento laminado brilhante.
                </p>
                {isPromoApplied && (
                  <div className="space-y-1.5 pt-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-800 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                      <Gift className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      Promoção de Inauguração: Paga 5 e leva 1 de BRINDE (6 fotos por 25 €)!
                    </span>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900 bg-amber-50/90 px-2.5 py-1.5 rounded-lg border border-amber-200/80">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>Limite de 1 combo promocional por cliente/pedido.</span>
                    </div>
                  </div>
                )}
                {hasPromoExceeded && (
                  <p className="text-[10.5px] text-amber-800 bg-amber-50/70 p-2 rounded-lg border border-amber-200/60 leading-relaxed">
                    * Como a promoção é limitada a 1 combo por cliente/pedido, as primeiras 6 unidades foram calculadas no valor promocional de 25 €, e as unidades adicionais na tabela normal.
                  </p>
                )}
              </div>

              {/* Packaging / Included Pink Box & Categorized Add-ons */}
              <div className="bg-white rounded-2xl p-4 border border-atelier-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between text-xs font-bold text-brand-dark">
                  <span className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-brand" />
                    <span>Embalagem & Itens Adicionais para a Caixa</span>
                  </span>
                  {selectedAddonsList.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedAddonQtys({})}
                      className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Limpar extras ({selectedAddonsList.length})
                    </button>
                  )}
                </div>

                {/* Standard Included Pink Box */}
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/60 text-xs flex items-start gap-3">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-brand-dark">Caixa Cor de Rosa Padrão (Já Incluída)</span>
                      <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0">
                        Grátis • Padrão
                      </span>
                    </div>
                    <p className="text-[11px] text-atelier-600 mt-0.5 leading-snug">
                      Já vem incluída gratuitamente em todas as encomendas. Caso escolha envio pelos CTT, colocamos também em envelope almofadado para proteção no transporte.
                    </p>
                  </div>
                </div>

                {/* Categorized Optional Add-ons */}
                {addons.length > 0 && (
                  <div className="space-y-4 pt-1">
                    <p className="text-[11px] font-semibold text-atelier-600">
                      Deseja acrescentar algum extra na sua caixa? <span className="font-normal text-atelier-500">(Toque na foto para ampliar)</span>
                    </p>

                    {ADDON_CATEGORIES.map((cat) => {
                      const catItems = addons.filter(
                        (a) => normalizeAddonCategory(a.category) === cat.id
                      );
                      if (catItems.length === 0) return null;

                      return (
                        <div key={cat.id} className="space-y-2">
                          <div className="flex items-center justify-between border-b border-atelier-100 pb-1">
                            <h5 className="text-[11px] font-extrabold uppercase tracking-wider text-brand-dark">
                              {cat.label}
                            </h5>
                            <span className="text-[10px] text-atelier-400">
                              {catItems.length} {catItems.length === 1 ? 'opção' : 'opções'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {catItems.map((addon) => {
                              const qty = selectedAddonQtys[addon.id] || 0;
                              const isSelected = qty > 0;
                              const hasStockLimit = typeof addon.stockQuantity === 'number';
                              const maxStock = hasStockLimit ? addon.stockQuantity : 999;
                              return (
                                <div
                                  key={addon.id}
                                  onClick={() => toggleAddon(addon)}
                                  className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-3 ${
                                    isSelected
                                      ? 'border-brand bg-brand-cream/60 ring-2 ring-brand/15'
                                      : 'border-atelier-200 hover:bg-atelier-50'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => {}}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleAddon(addon);
                                    }}
                                    className="accent-brand mt-1 w-3.5 h-3.5 shrink-0 cursor-pointer"
                                  />
                                  {addon.imageUrl && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setZoomedAddon(addon);
                                      }}
                                      className="relative w-14 h-14 rounded-lg overflow-hidden border border-atelier-200 hover:border-brand shrink-0 shadow-2xs group cursor-zoom-in"
                                      title="Clique para ampliar foto"
                                    >
                                      <img
                                        src={resolveAssetUrl(addon.imageUrl)}
                                        alt={addon.name}
                                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-200"
                                      />
                                      <span className="absolute bottom-0.5 right-0.5 bg-black/65 text-white p-0.5 rounded-md">
                                        <ZoomIn className="w-3 h-3" />
                                      </span>
                                    </button>
                                  )}
                                  <div className="flex-1 min-w-0 space-y-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-bold text-brand-dark truncate">{addon.name}</span>
                                      <span className="text-brand font-bold text-xs whitespace-nowrap">
                                        +{Number(addon.price).toFixed(2).replace('.', ',')} €
                                      </span>
                                    </div>

                                    {hasStockLimit && (
                                      <div className="flex items-center gap-1.5">
                                        {addon.stockQuantity > 10 ? (
                                          <span className="inline-block px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                            Em estoque
                                          </span>
                                        ) : addon.stockQuantity === 1 ? (
                                          <span className="inline-block px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                            Última unidade!
                                          </span>
                                        ) : (
                                          <span className="inline-block px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                                            Disponível: {addon.stockQuantity} un.
                                          </span>
                                        )}
                                      </div>
                                    )}

                                    {addon.description && (
                                      <p className="text-[10.5px] text-atelier-500 line-clamp-2 leading-snug">
                                        {addon.description}
                                      </p>
                                    )}

                                    {isSelected && (
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex items-center justify-between gap-2 pt-1.5"
                                      >
                                        <div className="inline-flex items-center rounded-lg border border-atelier-300 bg-white overflow-hidden">
                                          <button
                                            type="button"
                                            onClick={() => setAddonQty(addon, qty - 1)}
                                            className="px-2 py-0.5 text-xs font-extrabold text-brand-dark hover:bg-atelier-100 cursor-pointer"
                                            title="Diminuir quantidade"
                                          >
                                            −
                                          </button>
                                          <span className="px-2.5 py-0.5 text-[11px] font-extrabold text-brand-dark border-x border-atelier-200 min-w-[26px] text-center">
                                            {qty}
                                          </span>
                                          <button
                                            type="button"
                                            disabled={qty >= maxStock}
                                            onClick={() => setAddonQty(addon, qty + 1)}
                                            className="px-2 py-0.5 text-xs font-extrabold text-brand-dark hover:bg-atelier-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                                            title={qty >= maxStock ? 'Limite de estoque atingido' : 'Aumentar quantidade'}
                                          >
                                            +
                                          </button>
                                        </div>

                                        {qty > 1 && (
                                          <span className="text-[10.5px] font-bold text-brand">
                                            = {(Number(addon.price) * qty).toFixed(2).replace('.', ',')} €
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Shipping Selection (Portugal CTT & Google Sheets Options) */}
              <div className="bg-white rounded-2xl p-4 border border-atelier-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-brand-dark">
                  <span className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-brand" />
                    <span>Selecione a Modalidade de Envio (Portugal)</span>
                  </span>
                  <span className="text-[10px] text-atelier-500 font-normal">
                    Via CTT / InPost
                  </span>
                </div>

                <div className="space-y-2">
                  {shippingMethods.map((m) => {
                    const isSelected = selectedMethodId === m.id;
                    return (
                      <label
                        key={m.id}
                        className={`flex items-center justify-between p-3 rounded-xl border text-xs cursor-pointer transition-all ${
                          isSelected
                            ? 'border-brand bg-brand-cream/60 ring-2 ring-brand/10'
                            : 'border-atelier-200 hover:bg-atelier-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="shippingMethod"
                            checked={isSelected}
                            onChange={() => setSelectedMethodId(m.id)}
                            className="accent-brand"
                          />
                          <div>
                            <span className="font-bold text-brand-dark block">{m.name}</span>
                            <span className="text-[11px] text-atelier-500 block">{m.desc}</span>
                          </div>
                        </div>

                        <span className="font-bold text-brand text-sm whitespace-nowrap ml-2">
                          {m.fee === 0 ? 'Grátis' : `${m.fee.toFixed(2).replace('.', ',')} €`}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Customer Contact Information */}
              <div className="space-y-3">
                <h4 className="font-serif text-sm font-bold text-brand-dark flex items-center gap-1.5">
                  <User className="w-4 h-4 text-brand" />
                  <span>Os Seus Dados de Contacto</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                      O Seu Nome Completo *
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Maria Silva"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                      Telemóvel / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      placeholder="Ex: +351 912 345 678"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-atelier-700 mb-1">
                      O Seu E-mail (Para acompanhar a encomenda e receber o rastreio) *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-atelier-400 absolute left-3 top-2.5 pointer-events-none" />
                      <input
                        type="email"
                        placeholder="Ex: maria@email.com"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                      />
                    </div>
                  </div>
                </div>

                {/* RGPD Optional Marketing Consent */}
                <label className="flex items-start gap-2.5 p-3 rounded-xl border border-atelier-200 bg-atelier-50/70 hover:bg-atelier-50 cursor-pointer text-[11px] text-atelier-700 leading-snug">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="accent-brand mt-0.5 w-3.5 h-3.5 shrink-0 cursor-pointer"
                  />
                  <span>
                    Quero receber <strong>promoções, novidades e cupões</strong> da KM Personalizados por e-mail{' '}
                    <span className="text-atelier-500">(opcional — pode cancelar a qualquer momento).</span>
                  </span>
                </label>
              </div>

              {/* Delivery Address (Portugal Postal Code) */}
              <div className="space-y-3">
                <h4 className="font-serif text-sm font-bold text-brand-dark flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-brand" />
                  <span>Morada de Entrega em Portugal</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <input
                      type="text"
                      placeholder="Rua / Avenida"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Nº / Andar / Porta"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <input
                      type="text"
                      placeholder="Código Postal (XXXX-XXX)"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      maxLength={8}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand font-mono"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Freguesia / Concelho"
                      value={concelho}
                      onChange={(e) => setConcelho(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Distrito / Ilha"
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                    />
                  </div>
                </div>
              </div>

              {/* Totals Box in Euro */}
              <div className="bg-atelier-50 rounded-2xl p-4 border border-atelier-200 space-y-2 text-xs text-atelier-700">
                <div className="flex justify-between">
                  <span>Subtotal ({count} bótons + Caixa Rosa):</span>
                  <span className="font-semibold">{subtotal.toFixed(2).replace('.', ',')} €</span>
                </div>
                {selectedAddonsList.length > 0 && selectedAddonsList.map((a) => (
                  <div key={a.id} className="flex justify-between text-brand font-medium">
                    <span>Extra ({a.quantity > 1 ? `${a.quantity}× ` : ''}{a.name}):</span>
                    <span className="font-semibold">+{(Number(a.price) * (a.quantity || 1)).toFixed(2).replace('.', ',')} €</span>
                  </div>
                ))}
                <div className="flex justify-between">
                  <span>Envio ({selectedShipping.name}):</span>
                  <span className="font-semibold">
                    {shippingFee === 0 ? 'Grátis' : `${shippingFee.toFixed(2).replace('.', ',')} €`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-atelier-200 text-base font-bold text-brand-dark">
                  <span>Total da Encomenda:</span>
                  <span className="text-xl text-brand font-extrabold">
                    {grandTotal.toFixed(2).replace('.', ',')} €
                  </span>
                </div>
              </div>

              {/* Accepted Payments Preview */}
              <div className="bg-white rounded-xl p-3 border border-atelier-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-atelier-700">Formas de Pagamento Aceites:</span>
                <PaymentBadges size="small" />
              </div>

              {/* Finish Button */}
              <button
                disabled={isSubmitting || count < 2}
                onClick={handleFinishOrder}
                className="w-full py-4 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-atelier-300 text-white font-bold text-base shadow-tactile transition-all transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <span>{isSubmitting ? 'A salvar fotos & a criar encomenda...' : 'Salvar Fotos & Abrir no WhatsApp'}</span>
                <ArrowRight className="w-5 h-5" />
              </button>

              <div className="text-[11px] text-center text-atelier-500 space-y-1.5 pt-1">
                <p className="flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>As suas fotografias são guardadas apenas até a encomenda ser entregue, sendo depois apagadas.</span>
                </p>
                <p className="text-[10px] text-atelier-400">
                  * Artigos personalizados sob encomenda: em caso de desistência após o início da produção, será retido no mínimo 50% do valor para custos operacionais e de materiais.
                </p>
                {onOpenTerms && (
                  <button
                    onClick={onOpenTerms}
                    className="text-brand hover:underline font-semibold cursor-pointer block mx-auto text-xs"
                  >
                    Consulte os Termos de Uso, Cancelamento & Reembolso
                  </button>
                )}
              </div>

            </div>
          )}

        </div>

      </div>

      {/* Modal de Foto Ampliada para Itens Adicionais */}
      {zoomedAddon && (() => {
        const zoomedQty = selectedAddonQtys[zoomedAddon.id] || 0;
        const zoomedSelected = zoomedQty > 0;
        const zoomedHasStock = typeof zoomedAddon.stockQuantity === 'number';
        const zoomedMaxStock = zoomedHasStock ? zoomedAddon.stockQuantity : 999;
        return (
          <div
            onClick={() => setZoomedAddon(null)}
            className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl shadow-2xl border border-atelier-200"
            >
              <button
                type="button"
                onClick={() => setZoomedAddon(null)}
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                title="Fechar"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="bg-atelier-100 max-h-[55vh] overflow-hidden flex items-center justify-center">
                <img
                  src={resolveAssetUrl(zoomedAddon.imageUrl)}
                  alt={zoomedAddon.name}
                  className="w-full h-full max-h-[55vh] object-contain"
                />
              </div>

              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {getAddonCategoryLabel(zoomedAddon.category)}
                      </span>
                      {zoomedHasStock && (
                        zoomedAddon.stockQuantity > 10 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Em estoque
                          </span>
                        ) : zoomedAddon.stockQuantity === 1 ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            Última unidade!
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                            Disponível: {zoomedAddon.stockQuantity} un.
                          </span>
                        )
                      )}
                    </div>
                    <h4 className="font-serif text-lg font-bold text-brand-dark mt-1">
                      {zoomedAddon.name}
                    </h4>
                  </div>
                  <span className="text-base font-extrabold text-brand bg-brand-cream/80 px-3 py-1 rounded-xl shrink-0">
                    +{Number(zoomedAddon.price).toFixed(2).replace('.', ',')} €
                  </span>
                </div>

                {zoomedAddon.description && (
                  <p className="text-xs text-atelier-600 leading-relaxed">
                    {zoomedAddon.description}
                  </p>
                )}

                {zoomedSelected && (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-atelier-50 border border-atelier-200 text-xs">
                    <span className="font-semibold text-atelier-700">Quantidade:</span>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-atelier-300 bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setAddonQty(zoomedAddon, zoomedQty - 1)}
                          className="px-2.5 py-1 text-xs font-extrabold text-brand-dark hover:bg-atelier-100 cursor-pointer"
                        >
                          −
                        </button>
                        <span className="px-3 py-1 text-xs font-extrabold text-brand-dark border-x border-atelier-200">
                          {zoomedQty}
                        </span>
                        <button
                          type="button"
                          disabled={zoomedQty >= zoomedMaxStock}
                          onClick={() => setAddonQty(zoomedAddon, zoomedQty + 1)}
                          className="px-2.5 py-1 text-xs font-extrabold text-brand-dark hover:bg-atelier-100 disabled:opacity-35 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <span className="font-bold text-brand">
                        {(Number(zoomedAddon.price) * zoomedQty).toFixed(2).replace('.', ',')} €
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      toggleAddon(zoomedAddon);
                      setZoomedAddon(null);
                    }}
                    className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      zoomedSelected
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-brand hover:bg-brand-dark text-white'
                    }`}
                  >
                    {zoomedSelected
                      ? 'Remover da Minha Caixa'
                      : 'Adicionar à Minha Caixa'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomedAddon(null)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-atelier-700 bg-atelier-100 hover:bg-atelier-200 cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
