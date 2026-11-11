import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, MessageCircle, Copy, Check, ShoppingBag, ArrowRight } from 'lucide-react';

export function OrderDrawer({
  isOpen,
  onClose,
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  whatsappNumber,
}) {
  const [customerName, setCustomerName] = useState('');
  const [locationZone, setLocationZone] = useState('Gran Mendoza');
  const [orderNotes, setOrderNotes] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const totalAmount = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  const formatPrice = (val) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format(val);

  // Construcción del mensaje estructurado de WhatsApp
  const generateWhatsAppMessage = () => {
    let msg = `¡Hola Marisa! Quiero realizar un pedido desde la tienda online de *Jireh Regalería*:\n\n`;
    msg += `📋 *DETALLE DEL PEDIDO:*\n`;

    items.forEach((item) => {
      const itemSubtotal = item.product.price * item.quantity;
      msg += `• ${item.quantity}x ${item.product.name} (${formatPrice(item.product.price)} c/u) = ${formatPrice(itemSubtotal)}\n`;
    });

    msg += `\n💰 *TOTAL ESTIMADO:* ${formatPrice(totalAmount)} ARS\n\n`;
    msg += `👤 *DATOS PARA LA ENTREGA:*\n`;
    msg += `• Nombre: ${customerName.trim() || 'A coordinar'}\n`;
    msg += `• Zona / Localidad: ${locationZone}\n`;
    if (orderNotes.trim()) {
      msg += `• Detalle / Grabado personalizado: ${orderNotes.trim()}\n`;
    }
    msg += `\n¿Cómo coordinamos el pago y la entrega? ¡Muchas gracias!`;

    return msg;
  };

  const fullMessage = generateWhatsAppMessage();
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(fullMessage)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(fullMessage);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-50 overflow-hidden bg-stone-950/50 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-stone-200 overflow-hidden animate-in slide-in-from-right duration-300"
      >
        {/* Cabecera del Cajón */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-800" />
            <h2 className="font-serif text-lg font-bold text-stone-900">
              Mi Lista de Pedido
            </h2>
            <span className="text-xs font-mono text-stone-500">
              ({items.reduce((acc, i) => acc + i.quantity, 0)} {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? 'artículo' : 'artículos'})
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/50 transition-colors"
            aria-label="Cerrar pedido"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido Central: Lista de Artículos */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
              <ShoppingBag className="w-12 h-12 text-stone-300 mb-3" />
              <p className="font-serif text-stone-700 font-semibold text-lg mb-1">
                Tu lista está vacía
              </p>
              <p className="text-xs text-stone-500 max-w-xs mb-6">
                Explora el catálogo y agrega Biblias, mates personalizados, devocionales o regalos para armar tu pedido.
              </p>
              <button
                onClick={onClose}
                className="inline-flex items-center gap-2 px-4 py-2 bg-stone-900 text-white rounded-lg text-xs font-medium hover:bg-stone-800 transition-colors"
              >
                <span>Ir al catálogo</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              {/* Lista de productos en pedido */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex gap-3 p-3 bg-stone-50/70 border border-stone-200 rounded-xl"
                  >
                    {/* Miniatura */}
                    <div className="w-16 h-16 rounded-lg bg-stone-100 overflow-hidden shrink-0 border border-stone-200">
                      {item.product.image ? (
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs font-serif text-stone-400">
                          Jireh
                        </div>
                      )}
                    </div>

                    {/* Detalle */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-xs font-medium text-stone-900 line-clamp-1">
                          {item.product.name}
                        </h4>
                        <button
                          onClick={() => onRemoveItem(item.product.id)}
                          className="text-stone-400 hover:text-rose-600 p-1"
                          title="Eliminar artículo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        {/* Selector de cantidad */}
                        <div className="flex items-center border border-stone-300 rounded bg-white">
                          <button
                            onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                            className="p-1 hover:bg-stone-100 text-stone-600"
                            aria-label="Menos"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono text-xs font-semibold text-stone-900">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                            className="p-1 hover:bg-stone-100 text-stone-600"
                            aria-label="Más"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Subtotal por ítem */}
                        <span className="font-mono text-xs font-bold text-stone-800 tabular-nums">
                          {formatPrice(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Botón vaciar */}
              <div className="flex justify-end">
                <button
                  onClick={onClearCart}
                  className="text-xs text-stone-400 hover:text-stone-700 underline"
                >
                  Vaciar lista
                </button>
              </div>

              {/* Formulario para personalizar mensaje */}
              <div className="bg-amber-50/50 border border-amber-200/70 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                  Datos para tu mensaje de WhatsApp
                </h4>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Tu nombre (opcional)
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ej: Sofía o Familia González"
                    className="w-full text-xs px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-amber-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Zona de entrega / retiro
                  </label>
                  <select
                    value={locationZone}
                    onChange={(e) => setLocationZone(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-amber-700"
                  >
                    <option value="Gran Mendoza">Gran Mendoza (Capital, Godoy Cruz, Guaymallén, Las Heras)</option>
                    <option value="Tunuyán / Valle de Uco">Tunuyán / Valle de Uco (Mendoza)</option>
                    <option value="Maipú / Luján de Cuyo">Maipú / Luján de Cuyo</option>
                    <option value="Otra localidad / A coordinar">Otra localidad (consultar envío)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-stone-700 mb-1">
                    Notas o grabado personalizado (ej. frases para mates)
                  </label>
                  <textarea
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="Ej: Para el mate personalizado grabar 'Julián - Jeremías 29:11'..."
                    rows={2}
                    className="w-full text-xs px-3 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-amber-700 resize-none"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Pie del Cajón: Totales y Envío */}
        {items.length > 0 && (
          <div className="p-6 border-t border-stone-200 bg-stone-50 space-y-4">
            <div className="flex items-center justify-between text-stone-900">
              <span className="text-sm font-medium">Total Estimado:</span>
              <span className="font-serif text-2xl font-bold font-mono text-stone-900 tabular-nums">
                {formatPrice(totalAmount)}
              </span>
            </div>

            <p className="text-[11px] text-stone-500 leading-normal">
              Al presionar el botón se abrirá WhatsApp con el detalle estructurado de los productos para coordinar pago y entrega directamente con Marisa.
            </p>

            <div className="space-y-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2.5 text-white bg-emerald-700 hover:bg-emerald-800 shadow-md transition-all cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Enviar Pedido a WhatsApp</span>
              </a>

              <button
                onClick={handleCopy}
                className="w-full py-2 px-3 text-xs text-stone-600 hover:text-stone-900 bg-white border border-stone-300 rounded-lg flex items-center justify-center gap-1.5 hover:bg-stone-100 transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>¡Mensaje copiado al portapapeles!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar texto del pedido</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
