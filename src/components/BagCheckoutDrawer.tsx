import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, Lock, ShieldCheck, Trash2, X } from 'lucide-react';
import {
  COLOMBIAN_CITIES,
  formatCOP,
  FREE_SHIPPING_THRESHOLD_COP,
  GarmentItem,
  OrderRecord,
  PaymentMethod,
  STANDARD_SHIPPING_COP,
} from '../types';

interface BagCheckoutDrawerProps {
  open: boolean;
  items: GarmentItem[];
  user: User | null;
  onClose: () => void;
  onRemoveItem: (id: string) => void;
  onSignIn: () => void;
  onPlaceOrder: (payload: {
    buyerName: string;
    shippingAddress: string;
    shippingCity: string;
    paymentMethod: PaymentMethod;
    paymentSummary: string;
    subtotal: number;
    shippingFee: number;
    total: number;
  }) => Promise<OrderRecord>;
}

export function BagCheckoutDrawer({
  open,
  items,
  user,
  onClose,
  onRemoveItem,
  onSignIn,
  onPlaceOrder,
}: BagCheckoutDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [shippingCity, setShippingCity] = useState<string>(COLOMBIAN_CITIES[0]);
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pse');
  const [cardLast4, setCardLast4] = useState('');
  const [nequiPhone, setNequiPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD_COP;
  const shippingFee = items.length === 0 || freeShipping ? 0 : STANDARD_SHIPPING_COP;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_COP - subtotal);

  const handleClose = () => {
    setError('');
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const resolvedName = (buyerName || user?.displayName || '').trim();
    if (resolvedName.length < 2) {
      setError('Ingresa el nombre de quien recibe el pedido.');
      return;
    }
    if (shippingAddress.trim().length < 5) {
      setError('Ingresa una dirección completa de envío en Colombia.');
      return;
    }

    let paymentSummary = 'PSE · Transferencia bancaria verificada';
    if (paymentMethod === 'card') {
      const digits = cardLast4.replace(/\D/g, '').slice(-4);
      if (digits.length < 4) {
        setError('Ingresa los últimos 4 dígitos de tu tarjeta para validar el pago.');
        return;
      }
      paymentSummary = `Tarjeta terminada en •••• ${digits}`;
    } else if (paymentMethod === 'nequi') {
      const digits = nequiPhone.replace(/\D/g, '');
      if (digits.length < 10) {
        setError('Ingresa tu número celular Nequi / Daviplata de 10 dígitos.');
        return;
      }
      paymentSummary = `Nequi / Daviplata •••• ${digits.slice(-4)}`;
    } else if (paymentMethod === 'cod') {
      paymentSummary = 'Pago contra entrega al recibir en casa';
    }

    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        buyerName: resolvedName,
        shippingAddress: shippingAddress.trim(),
        shippingCity,
        paymentMethod,
        paymentSummary,
        subtotal,
        shippingFee,
        total,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch {
      setError('No pudimos confirmar tu pedido en este momento. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161514]/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Bolsa de compras y pago seguro"
    >
      <div className="w-full max-w-md bg-[#FAFAF8] h-full flex flex-col border-l border-[#E5E3DD] shadow-2xl">
        {/* Encabezado */}
        <div className="px-6 py-5 bg-white border-b border-[#E5E3DD] flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#161514]">
              {step === 'bag'
                ? 'Tu Bolsa'
                : step === 'checkout'
                  ? 'Pago Seguro'
                  : 'Pedido Confirmado'}
            </h2>
            {step === 'bag' && (
              <p className="text-xs text-[#57534E] tabular-nums">
                {items.length} prenda{items.length === 1 ? '' : 's'} seleccionada{items.length === 1 ? '' : 's'}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar bolsa"
            className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#161514] hover:bg-[#F3F2EF]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="bg-white border border-[#E5E3DD] rounded-2xl p-6 space-y-5">
              <div className="flex items-center gap-3 text-[#166534]">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-[#57534E]">
                    Orden #{confirmedOrder.id.toUpperCase()}
                  </p>
                  <h3 className="font-editorial text-xl font-semibold text-[#161514]">
                    ¡Gracias por tu compra circular!
                  </h3>
                </div>
              </div>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Tu pedido está confirmado y en preparación. Recibirás tu guía de envío nacional hacia{' '}
                <strong className="text-[#161514]">{confirmedOrder.shippingCity}</strong>.
              </p>
              <div className="border-t border-[#E5E3DD] pt-4 space-y-2 text-xs tabular-nums">
                <div className="flex justify-between text-[#57534E]">
                  <span>Destinataria</span>
                  <span className="text-[#161514] font-medium">{confirmedOrder.buyerName}</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>Dirección</span>
                  <span className="text-[#161514] font-medium text-right max-w-[200px]">
                    {confirmedOrder.shippingAddress}
                  </span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>Método de pago</span>
                  <span className="text-[#161514] font-medium">{confirmedOrder.paymentSummary}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#161514] pt-2 border-t border-[#E5E3DD]">
                  <span>Total pagado</span>
                  <span>{formatCOP(confirmedOrder.total)} COP</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 text-sm font-semibold bg-[#161514] text-white rounded-xl hover:bg-[#6B2142] transition-colors"
              >
                Seguir explorando
              </button>
            </div>
          ) : step === 'bag' ? (
            items.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <p className="font-editorial text-xl text-[#161514]">
                  Tu bolsa está vacía
                </p>
                <p className="text-sm text-[#57534E] max-w-xs mx-auto">
                  Explora prendas únicas pre-amadas en tallas 1X a 5X seleccionadas por nuestra comunidad en Colombia.
                </p>
              </div>
            ) : (
              <>
                <div className="text-xs text-[#57534E] bg-white border border-[#E5E3DD] rounded-xl p-3.5 tabular-nums">
                  {freeShipping ? (
                    <span className="text-[#166534] font-medium">
                      Tienes envío nacional gratis en Colombia incluido en este pedido.
                    </span>
                  ) : (
                    <span>
                      Te faltan <strong className="text-[#161514]">{formatCOP(remainingForFree)}</strong> para tener envío nacional gratis (compras desde {formatCOP(FREE_SHIPPING_THRESHOLD_COP)}).
                    </span>
                  )}
                </div>

                <div className="divide-y divide-[#E5E3DD] bg-white border border-[#E5E3DD] rounded-xl px-4">
                  {items.map((item) => (
                    <div key={item.id} className="py-4 flex gap-4">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-16 h-20 object-cover object-top rounded-lg bg-[#F3F2EF] shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs text-[#57534E]">
                          {item.brand} · Talla {item.size}
                        </p>
                        <p className="text-sm font-semibold text-[#161514] line-clamp-2 leading-snug">
                          {item.title}
                        </p>
                        <p className="text-sm font-semibold text-[#6B2142] tabular-nums">
                          {formatCOP(item.price)} COP
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Quitar ${item.title}`}
                        className="self-start p-2 text-[#57534E] hover:text-[#991B1B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#57534E]">
                  <ShieldCheck className="w-4 h-4 text-[#6B2142] shrink-0 mt-0.5" />
                  <span>
                    Tu dinero queda protegido hasta que recibes la prenda y confirmas que las medidas y el estado son tal como se describieron.
                  </span>
                </div>
              </>
            )
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
              <div className="space-y-3 bg-white border border-[#E5E3DD] rounded-xl p-5">
                <h3 className="font-sans text-xs font-semibold text-[#161514]">
                  1. Datos de envío nacional
                </h3>
                <label className="block space-y-1">
                  <span className="text-xs text-[#57534E]">Nombre completo</span>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={user?.displayName || 'Ej. Laura Gómez'}
                    className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#57534E]">Ciudad en Colombia</span>
                  <select
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  >
                    {COLOMBIAN_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#57534E]">Dirección y barrio</span>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Ej. Cra 15 # 85-20 Apto 402, Chapinero"
                    className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  />
                </label>
              </div>

              <div className="space-y-3 bg-white border border-[#E5E3DD] rounded-xl p-5">
                <h3 className="font-sans text-xs font-semibold text-[#161514]">
                  2. Medio de pago seguro
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'pse', label: 'PSE Bancos' },
                      { id: 'nequi', label: 'Nequi / Daviplata' },
                      { id: 'card', label: 'Tarjeta' },
                      { id: 'cod', label: 'Contra entrega' },
                    ] as { id: PaymentMethod; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`py-2.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        paymentMethod === m.id
                          ? 'border-[#6B2142] bg-[#FAF2F5] text-[#6B2142]'
                          : 'border-[#E5E3DD] bg-[#FAFAF8] text-[#57534E] hover:text-[#161514]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {paymentMethod === 'card' && (
                  <label className="block space-y-1 pt-1">
                    <span className="text-xs text-[#57534E]">
                      Últimos 4 dígitos de tu tarjeta (verificación cifrada)
                    </span>
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, ''))}
                      placeholder="4242"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                    />
                  </label>
                )}

                {paymentMethod === 'nequi' && (
                  <label className="block space-y-1 pt-1">
                    <span className="text-xs text-[#57534E]">
                      Número celular Nequi o Daviplata
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={nequiPhone}
                      onChange={(e) => setNequiPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="3101234567"
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                    />
                  </label>
                )}

                {paymentMethod === 'pse' && (
                  <p className="text-xs text-[#57534E] pt-1">
                    Débito directo desde tu banco en Colombia con confirmación instantánea y respaldo de El Closet de Juli.
                  </p>
                )}

                {paymentMethod === 'cod' && (
                  <p className="text-xs text-[#57534E] pt-1">
                    Paga en efectivo o datáfono al mensajero en ciudades principales al recibir tu paquete.
                  </p>
                )}
              </div>

              {error && <p className="text-xs text-[#991B1B] font-medium">{error}</p>}
            </form>
          )}
        </div>

        {/* Pie fijo con totales y CTA */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#E5E3DD] space-y-4">
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-[#57534E]">
                <span>Subtotal</span>
                <span>{formatCOP(subtotal)} COP</span>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <span>Envío nacional</span>
                <span>{shippingFee === 0 ? 'Gratis' : `${formatCOP(shippingFee)} COP`}</span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#161514] pt-2 border-t border-[#E5E3DD]">
                <span>Total</span>
                <span>{formatCOP(total)} COP</span>
              </div>
            </div>

            {step === 'bag' ? (
              user ? (
                <button
                  type="button"
                  onClick={() => {
                    setBuyerName(user.displayName || '');
                    setStep('checkout');
                  }}
                  className="w-full py-3.5 px-6 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] transition-colors flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Continuar al pago seguro</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full py-3.5 px-6 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] transition-colors"
                >
                  Ingresar con Google para pagar
                </button>
              )
            ) : (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 text-xs font-semibold text-[#57534E] bg-[#F3F2EF] rounded-xl hover:text-[#161514] whitespace-nowrap"
                >
                  Volver
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 px-5 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] disabled:opacity-50 transition-colors"
                >
                  {submitting
                    ? 'Procesando pedido...'
                    : `Confirmar — ${formatCOP(total)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
