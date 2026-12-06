import React, { useState } from 'react';
import { X, Search, Package, Clock, CheckCircle2, Truck, AlertCircle, Mail, Phone, Copy, Check } from 'lucide-react';
import { getSavedOrderCodes } from '../utils/storage';
import { apiUrl, resolveAssetUrl } from '../utils/api';

export default function OrderTrackingModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  const [code, setCode] = useState('');
  const [lookupMode, setLookupMode] = useState('code'); // 'code' | 'email'
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [foundOrders, setFoundOrders] = useState([]);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  const savedCodes = getSavedOrderCodes();

  const handleSearch = async (searchCode) => {
    const targetCode = searchCode || code;
    if (!targetCode.trim()) {
      setError('Por favor, informe o código da encomenda (Ex: #BOT-1234).');
      return;
    }

    setLoading(true);
    setError('');
    setOrder(null);
    setFoundOrders([]);

    try {
      const clean = targetCode.trim();
      const res = await fetch(apiUrl(`/api/orders/${encodeURIComponent(clean)}`));
      if (res.ok) {
        const data = await res.json();
        setOrder(data);
      } else {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || 'Encomenda não encontrada. Verifique o código e tente novamente.');
      }
    } catch (err) {
      setError('Erro de conexão ao consultar estado da encomenda.');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLookup = async () => {
    if (!lookupEmail.trim() || !lookupPhone.trim()) {
      setError('Informe o e-mail e o telemóvel usados no pedido.');
      return;
    }

    setLoading(true);
    setError('');
    setOrder(null);
    setFoundOrders([]);

    try {
      const res = await fetch(apiUrl('/api/orders/lookup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: lookupEmail.trim().toLowerCase(),
          phone: lookupPhone.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.orders) && data.orders.length > 0) {
        if (data.orders.length === 1) {
          setOrder(data.orders[0]);
        } else {
          setFoundOrders(data.orders);
        }
      } else {
        setError(data.error || 'Nenhuma encomenda encontrada para este e-mail e telemóvel.');
      }
    } catch {
      setError('Erro de conexão ao procurar as suas encomendas.');
    } finally {
      setLoading(false);
    }
  };

  const getStepStatus = (stepName) => {
    if (!order) return 'upcoming';
    const statusOrder = ['Pendente', 'Em Produção', 'Pronto', 'Enviado', 'Concluído'];
    const currentIdx = statusOrder.indexOf(order.status);
    const stepIdx = statusOrder.indexOf(stepName);

    if (currentIdx > stepIdx) return 'completed';
    if (currentIdx === stepIdx) return 'current';
    return 'upcoming';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-atelier-200 overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 bg-atelier-50 border-b border-atelier-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-brand" />
            <h3 className="font-serif font-bold text-lg text-brand-dark">
              Acompanhar Encomenda (Portugal)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-atelier-400 hover:text-atelier-700 hover:bg-atelier-200/60 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          
          {/* Search bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-atelier-700">
                {lookupMode === 'code'
                  ? 'Digite o código da sua encomenda (#BOT-XXXX):'
                  : 'Consultar pelo E-mail e Telemóvel do pedido:'}
              </label>
              <button
                type="button"
                onClick={() => {
                  setLookupMode(lookupMode === 'code' ? 'email' : 'code');
                  setError('');
                  setFoundOrders([]);
                }}
                className="text-[11px] font-semibold text-brand hover:underline cursor-pointer shrink-0"
              >
                {lookupMode === 'code' ? 'Esqueceu o código? Buscar por E-mail' : 'Voltar para Código #BOT'}
              </button>
            </div>

            {lookupMode === 'code' ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="#BOT-XXXX"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full px-4 py-2.5 text-sm font-mono uppercase rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                />
                <button
                  onClick={() => handleSearch()}
                  disabled={loading}
                  className="px-5 py-2.5 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-atelier-50 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Search className="w-4 h-4" />
                  <span>{loading ? 'A procurar...' : 'Consultar'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <div className="relative sm:col-span-2">
                  <Mail className="w-3.5 h-3.5 text-atelier-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    placeholder="Seu e-mail"
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    className="w-full pl-8 pr-3 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                  />
                </div>
                <div className="relative sm:col-span-2">
                  <Phone className="w-3.5 h-3.5 text-atelier-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    placeholder="Telemóvel usado no pedido"
                    value={lookupPhone}
                    onChange={(e) => setLookupPhone(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleEmailLookup()}
                    className="w-full pl-8 pr-3 py-2.5 text-xs rounded-xl border border-atelier-300 focus:outline-none focus:border-brand"
                  />
                </div>
                <button
                  onClick={handleEmailLookup}
                  disabled={loading}
                  className="sm:col-span-1 px-4 py-2.5 bg-brand hover:bg-brand-dark disabled:bg-atelier-300 text-atelier-50 font-bold text-xs rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{loading ? '...' : 'Buscar'}</span>
                </button>
              </div>
            )}

            {/* Quick search chips */}
            {lookupMode === 'code' && savedCodes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-atelier-500">
                <span>Encomendas Recentes:</span>
                {savedCodes.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      setCode(c);
                      handleSearch(c);
                    }}
                    className="px-2 py-0.5 rounded-md bg-atelier-100 hover:bg-atelier-200 text-brand font-mono font-semibold cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Multiple matches from email lookup */}
          {foundOrders.length > 1 && !order && (
            <div className="space-y-2">
              <p className="text-xs font-bold text-brand-dark">Encontrámos {foundOrders.length} encomendas:</p>
              <div className="space-y-2">
                {foundOrders.map((ord) => (
                  <button
                    key={ord.code}
                    onClick={() => setOrder(ord)}
                    className="w-full text-left p-3 rounded-xl border border-atelier-200 hover:border-brand bg-atelier-50 hover:bg-brand-cream/40 flex items-center justify-between text-xs cursor-pointer transition-colors"
                  >
                    <div>
                      <span className="font-mono font-bold text-brand mr-2">{ord.code}</span>
                      <span className="text-atelier-700 font-semibold">{ord.kitName}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-brand text-white text-[10px] font-bold">
                      {ord.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tracking Result View */}
          {order && (
            <div className="space-y-6 pt-2">
              
              {/* Order Info Bar */}
              <div className="bg-atelier-50 rounded-2xl p-4 border border-atelier-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-atelier-500 uppercase block">
                    Encomenda {order.code}
                  </span>
                  <span className="font-serif font-bold text-base text-brand-dark">
                    {order.customerName}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-bold text-atelier-500 uppercase block">
                    Estado Atual
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-bold bg-brand text-atelier-50">
                    {order.status}
                  </span>
                </div>
              </div>

              {/* Tracking Code Banner when available */}
              {order.trackingCode && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                      Código de Rastreio ({order.shippingType || 'CTT / InPost'})
                    </span>
                    <span className="font-mono font-extrabold text-sm text-emerald-950">
                      {order.trackingCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(order.trackingCode);
                      setCopiedTracking(true);
                      setTimeout(() => setCopiedTracking(false), 2000);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedTracking ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTracking ? 'Copiado!' : 'Copiar Rastreio'}</span>
                  </button>
                </div>
              )}

              {/* Status Timeline */}
              <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-atelier-200">
                {[
                  { title: 'Pendente', desc: 'Encomenda registada e a aguardar pagamento no WhatsApp' },
                  { title: 'Em Produção', desc: 'Impressão 300 DPI e prensa dos bótons ímãs' },
                  { title: 'Pronto', desc: 'Embalado e pronto para envio pelos CTT' },
                  { title: 'Enviado', desc: 'Expedido via CTT (em distribuição postal)' },
                  { title: 'Concluído', desc: 'Entregue com sucesso' }
                ].map((step, i) => {
                  const state = getStepStatus(step.title);
                  return (
                    <div key={i} className="relative">
                      <div
                        className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 transition-colors ${
                          state === 'completed'
                            ? 'bg-emerald-600 border-emerald-600'
                            : state === 'current'
                            ? 'bg-brand border-brand ring-4 ring-brand/20'
                            : 'bg-white border-atelier-300'
                        }`}
                      />
                      <h4 className={`text-xs font-bold ${state === 'current' ? 'text-brand' : 'text-atelier-800'}`}>
                        {step.title}
                      </h4>
                      <p className="text-[11px] text-atelier-500 mt-0.5">
                        {step.desc}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Items Preview */}
              {order.items && order.items.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-atelier-100">
                  <span className="text-xs font-bold text-atelier-700 block">
                    Fotos da Encomenda ({order.items.length} itens):
                  </span>
                  <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
                    {order.items.map((it, idx) => (
                      <div
                        key={idx}
                        className="w-14 h-14 rounded-xl overflow-hidden border border-atelier-200 shrink-0 bg-atelier-100"
                      >
                        <img
                          src={resolveAssetUrl(it.previewUrl)}
                          alt={`Item ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
