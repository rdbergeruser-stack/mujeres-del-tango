'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useCart } from '@/context/CartContext';
import {
  formatCurrency,
  buildWhatsAppLink,
  formatDetailedAddress,
  parseDetailedAddress,
  getEmptyAddress,
  AddressData,
} from '@/lib/utils';
import AddressForm from '@/components/AddressForm';
import {
  ArrowLeft,
  Minus,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  ShoppingCart,
  AlertCircle,
  Send,
  Truck,
  MapPin,
} from 'lucide-react';

export default function CarritoPage() {
  const router = useRouter();
  const supabase = createClient();
  const { items, totalItems, subtotal, updateQuantity, removeItem, clearCart } = useCart();

  const [user, setUser] = useState<any>(null);
  const [deliveryType, setDeliveryType] = useState<'retiro' | 'envio'>('retiro');
  const [shippingAddressData, setShippingAddressData] = useState<AddressData>(getEmptyAddress());
  const [referenceCode, setReferenceCode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderCompleted, setOrderCompleted] = useState<{
    summaryText: string;
    totalAmount: number;
    refCode: string;
  } | null>(null);

  const [copiedField, setCopiedField] = useState<'alias' | 'cbu' | null>(null);

  const bankAlias = process.env.NEXT_PUBLIC_BANK_ALIAS || 'mujeres.del.tango';
  const bankCbu = process.env.NEXT_PUBLIC_BANK_CBU || '0000003100012345678901';
  const bankHolder = process.env.NEXT_PUBLIC_BANK_HOLDER || 'Maris - Mujeres del Tango';

  useEffect(() => {
    async function loadUser() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user) {
        const { data: prof } = await supabase
          .from('tango_profiles')
          .select('address')
          .eq('id', user.id)
          .maybeSingle();
        if ((prof as any)?.address) {
          setShippingAddressData(parseDetailedAddress((prof as any).address));
        }
      }
    }
    loadUser();
  }, []);

  const handleCopy = (val: string, field: 'alias' | 'cbu') => {
    navigator.clipboard.writeText(val);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleConfirmCartOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      router.push('/login?redirect=/carrito');
      return;
    }

    if (items.length === 0) return;

    if (!referenceCode.trim()) {
      setErrorMsg('Por favor ingresá el número de comprobante o referencia de la transferencia.');
      return;
    }

    if (deliveryType === 'envio' && (!shippingAddressData.street.trim() || !shippingAddressData.number.trim())) {
      setErrorMsg('Por favor completá al menos la calle y el número para el envío a domicilio.');
      return;
    }

    const finalAddress = deliveryType === 'envio' ? formatDetailedAddress(shippingAddressData) : '';

    try {
      setSubmitting(true);

      // Registrar cada prenda del carrito en /api/notify-payment
      for (const item of items) {
        const res = await fetch('/api/notify-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            remera_id: item.remera.id,
            selected_size: item.selectedSize,
            selected_color: item.selectedColor,
            quantity: item.quantity,
            delivery_type: deliveryType,
            shipping_address: finalAddress,
            reference_code: referenceCode.trim(),
            notes: notes.trim() || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Error al registrar "${item.remera.title}"`);
        }
      }

      const itemsListText = items
        .map((i) => `${i.quantity}x ${i.remera.title} (Talle ${i.selectedSize}, ${i.selectedColor})`)
        .join(' | ');

      setOrderCompleted({
        summaryText: itemsListText,
        totalAmount: subtotal,
        refCode: referenceCode.trim(),
      });
      clearCart();
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error al registrar tu pedido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface py-8 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Volver + Título */}
        <div className="space-y-3 border-b border-dark-outline-variant pb-5">
          <a
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-dark-secondary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Seguir comprando</span>
          </a>
          <h1 className="font-headline text-3xl sm:text-4xl font-bold text-dark-on-surface">
            Tu carrito
          </h1>
          <p className="text-sm text-dark-on-surface-variant">
            Revisá tus remeras, elegí la modalidad de entrega y realizá la transferencia directa.
          </p>
        </div>

        {/* Estado: Compra completada */}
        {orderCompleted ? (
          <div className="max-w-xl mx-auto bg-dark-surface-container-low rounded-3xl p-8 border border-dark-outline-variant text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-dark-primary-container text-dark-on-primary-container flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-dark-on-surface">
              ¡Pedido registrado!
            </h2>
            <p className="text-sm text-dark-on-surface-variant">
              Guardamos tu compra y el comprobante <span className="font-mono text-dark-secondary">{orderCompleted.refCode}</span>. Enviá el mensaje a Maris para coordinar la entrega.
            </p>
            <div className="p-4 rounded-xl bg-dark-surface-container border border-dark-outline-variant text-xs text-left space-y-1.5 text-dark-on-surface-variant">
              <p><strong className="text-dark-on-surface">Detalle:</strong> {orderCompleted.summaryText}</p>
              <p><strong className="text-dark-on-surface">Total transferido:</strong> <span className="font-mono text-dark-primary">{formatCurrency(orderCompleted.totalAmount)}</span></p>
            </div>
            <div className="flex flex-col gap-2.5 pt-2">
              <a
                href={buildWhatsAppLink(
                  '5493435439216',
                  `Hola Maris, acabo de comprar: ${orderCompleted.summaryText}. Total: ${formatCurrency(orderCompleted.totalAmount)}. Comprobante: ${orderCompleted.refCode}.`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 px-5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container font-semibold text-sm flex items-center justify-center gap-2 hover:opacity-90"
              >
                <Send className="w-4 h-4" />
                <span>Enviar comprobante por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => router.push('/mis-compras')}
                className="w-full py-3 px-5 rounded-[10px] bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface text-xs font-semibold hover:bg-dark-surface-container-high"
              >
                Ver mis compras
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Estado: Carrito vacío */
          <div className="bg-dark-surface-container-low rounded-3xl p-12 text-center border border-dark-outline-variant space-y-4">
            <div className="w-14 h-14 rounded-full bg-dark-surface-container border border-dark-outline-variant flex items-center justify-center mx-auto text-dark-secondary">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <h2 className="font-headline text-2xl font-bold text-dark-on-surface">
              Tu carrito está vacío
            </h2>
            <p className="text-sm text-dark-on-surface-variant max-w-md mx-auto">
              Explorá el catálogo de Mujeres del Tango y sumá tus diseños favoritos en el talle que prefieras.
            </p>
            <a
              href="/#catalogo"
              className="inline-flex items-center justify-center px-6 py-3 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container font-semibold text-sm hover:opacity-90"
            >
              Explorar catálogo
            </a>
          </div>
        ) : (
          /* Layout 12 columnas (Stitch: 7 izq + 5 der) */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Columna Izquierda: Items & Modalidad de entrega (7 cols) */}
            <section className="lg:col-span-7 space-y-6">
              <div className="space-y-4">
                {items.map((item) => (
                  <article
                    key={item.key}
                    className="p-4 sm:p-5 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant flex items-center gap-4 sm:gap-5"
                  >
                    <div className="w-20 sm:w-24 aspect-square shrink-0 rounded-xl overflow-hidden bg-dark-surface-container border border-dark-outline-variant">
                      <img
                        src={item.remera.image_url || '/images/hero-banner.jpg'}
                        alt={item.remera.title}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary">
                          {item.remera.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label="Quitar del carrito"
                          className="p-1 text-dark-on-surface-variant hover:text-dark-error transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <h2 className="font-title text-base sm:text-lg font-semibold text-dark-on-surface leading-snug">
                        {item.remera.title}
                      </h2>
                      <p className="text-xs text-dark-on-surface-variant">
                        Color: {item.selectedColor} · Talle: <span className="font-mono">{item.selectedSize}</span>
                      </p>

                      <div className="pt-2 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center rounded-lg border border-dark-outline-variant bg-dark-surface-container">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, -1)}
                            aria-label="Quitar una unidad"
                            className="w-8 h-8 inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-high rounded-l-lg"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-xs tabular-nums text-dark-on-surface">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.key, 1)}
                            aria-label="Agregar una unidad"
                            className="w-8 h-8 inline-flex items-center justify-center text-dark-on-surface hover:bg-dark-surface-container-high rounded-r-lg"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-mono text-base sm:text-lg font-semibold tabular-nums text-dark-on-surface">
                          {formatCurrency(Number(item.remera.price) * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {/* Modalidad de Entrega */}
              <div className="p-5 sm:p-6 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant space-y-4">
                <h2 className="font-title text-lg font-semibold text-dark-on-surface">
                  Modalidad de entrega
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryType === 'retiro'}
                    onClick={() => setDeliveryType('retiro')}
                    className={`p-4 rounded-xl text-left flex flex-col gap-1 transition-colors ${
                      deliveryType === 'retiro'
                        ? 'border-2 border-dark-secondary bg-dark-surface-container'
                        : 'border border-dark-outline-variant bg-dark-surface-container-lowest hover:border-dark-secondary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-dark-on-surface flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-dark-secondary" />
                        Punto de retiro
                      </span>
                      <span className="font-mono text-xs text-dark-secondary">Sin cargo</span>
                    </div>
                    <span className="text-xs text-dark-on-surface-variant">
                      A coordinar día y horario con Maris.
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={deliveryType === 'envio'}
                    onClick={() => setDeliveryType('envio')}
                    className={`p-4 rounded-xl text-left flex flex-col gap-1 transition-colors ${
                      deliveryType === 'envio'
                        ? 'border-2 border-dark-secondary bg-dark-surface-container'
                        : 'border border-dark-outline-variant bg-dark-surface-container-lowest hover:border-dark-secondary'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-dark-on-surface flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-dark-secondary" />
                        Envío a domicilio
                      </span>
                      <span className="font-mono text-xs text-dark-on-surface-variant">A coordinar</span>
                    </div>
                    <span className="text-xs text-dark-on-surface-variant">
                      Despacho a todo el país por correo.
                    </span>
                  </button>
                </div>

                {deliveryType === 'envio' && (
                  <div className="pt-2">
                    <AddressForm
                      value={shippingAddressData}
                      onChange={setShippingAddressData}
                      required
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Columna Derecha: Resumen y Transferencia (5 cols) */}
            <aside className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant space-y-6">
              <h2 className="font-headline text-2xl font-semibold text-dark-on-surface">
                Resumen y transferencia
              </h2>

              {/* Totales */}
              <div className="space-y-2.5 pb-4 border-b border-dark-outline-variant text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-dark-on-surface-variant">
                    Subtotal ({totalItems} {totalItems === 1 ? 'remera' : 'remeras'})
                  </span>
                  <span className="font-mono tabular-nums text-dark-on-surface">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-dark-on-surface-variant">Entrega</span>
                  <span className="font-mono text-xs text-dark-secondary">
                    {deliveryType === 'retiro' ? 'Sin cargo' : 'A coordinar por correo'}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <span className="text-base font-semibold text-dark-on-surface">
                    Total a transferir
                  </span>
                  <span className="font-mono text-2xl font-semibold tabular-nums text-dark-primary">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
              </div>

              {/* Datos Bancarios */}
              <div className="p-4 rounded-xl bg-dark-surface-container border border-dark-outline-variant space-y-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary block">
                  Datos bancarios · {bankHolder}
                </span>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] text-dark-on-surface-variant block">Alias</span>
                    <span className="font-mono text-xs text-dark-on-surface break-all">{bankAlias}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(bankAlias, 'alias')}
                    className="px-3 py-1.5 rounded-lg border border-dark-outline-variant text-xs font-semibold text-dark-secondary hover:bg-dark-surface-container-high inline-flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedField === 'alias' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[11px] text-dark-on-surface-variant block">CBU</span>
                    <span className="font-mono text-xs tabular-nums text-dark-on-surface break-all">{bankCbu}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(bankCbu, 'cbu')}
                    className="px-3 py-1.5 rounded-lg border border-dark-outline-variant text-xs font-semibold text-dark-secondary hover:bg-dark-surface-container-high inline-flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedField === 'cbu' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Formulario de Comprobante */}
              <form onSubmit={handleConfirmCartOrder} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-dark-on-surface mb-1">
                    Número de comprobante / referencia <span className="text-dark-primary">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 123456789 o código de operación"
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-dark-on-surface-variant mb-1">
                    Aclaraciones para Maris (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Horario preferido de entrega"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                  />
                </div>

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-dark-error-container border border-dark-error text-dark-on-error-container text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {user ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2 transition-opacity"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Registrando pedido...' : 'Confirmar y avisar a Maris'}</span>
                  </button>
                ) : (
                  <a
                    href="/login?redirect=/carrito"
                    className="w-full py-3.5 px-5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-semibold text-sm flex items-center justify-center transition-opacity"
                  >
                    Ingresá con tu cuenta para confirmar
                  </a>
                )}

                <p className="text-[11px] text-center text-dark-on-surface-variant">
                  Maris verifica la transferencia y prepara tu envío en el día.
                </p>
              </form>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
