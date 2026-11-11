import React, { useState } from 'react';
import { X, Check, MessageCircle, ShoppingBag, Plus, Minus, PackageCheck, PackageX } from 'lucide-react';

export function ProductModal({ product, onClose, onAddToCart, whatsappNumber }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const formattedPrice = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(product.price);

  const handleAdd = () => {
    onAddToCart(product, quantity);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      onClose();
    }, 800);
  };

  const directWhatsAppUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `¡Hola Marisa! Me interesa consultar por el producto: *${product.name}* (${formattedPrice}). ¿Tienen disponibilidad para coordinar la entrega?`
  )}`;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-stone-200"
      >
        {/* Botón Cerrar */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 text-stone-500 hover:text-stone-800 bg-white/80 hover:bg-white rounded-full shadow-xs transition-colors"
          aria-label="Cerrar ficha"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Imagen de Producto */}
          <div className="relative bg-stone-100 aspect-square md:aspect-auto overflow-hidden">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-stone-100 text-stone-400">
                <span className="font-serif text-stone-500">{product.name}</span>
              </div>
            )}
            
            {product.tag && (
              <span className="absolute top-4 left-4 px-2.5 py-1 text-xs font-semibold bg-amber-900/90 text-white rounded">
                {product.tag}
              </span>
            )}
          </div>

          {/* Información y Compra */}
          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-stone-500 uppercase tracking-wider mb-2">
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>Jireh Regalería</span>
              </div>

              <h2 className="font-serif text-2xl font-bold text-stone-900 mb-3 leading-snug">
                {product.name}
              </h2>

              <div className="flex items-baseline gap-3 mb-4">
                <span className="text-2xl font-bold font-mono text-stone-900 tabular-nums">
                  {formattedPrice}
                </span>
                <span className="text-xs text-stone-400">por unidad</span>
              </div>

              {/* Indicador de Disponibilidad */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium mb-6 bg-stone-100">
                {product.available ? (
                  <>
                    <PackageCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-800">Disponible para entrega inmediata</span>
                  </>
                ) : (
                  <>
                    <PackageX className="w-4 h-4 text-rose-600" />
                    <span className="text-rose-800">Agotado temporalmente (consultar reposición)</span>
                  </>
                )}
              </div>

              <div className="space-y-2 mb-6 text-sm text-stone-600 leading-relaxed">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400">Descripción</h4>
                <p>{product.description}</p>
              </div>
            </div>

            {/* Controles de Compra / WhatsApp */}
            <div className="pt-4 border-t border-stone-200 space-y-3">
              {product.available ? (
                <>
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="text-xs font-medium text-stone-600">Cantidad:</span>
                    <div className="flex items-center border border-stone-300 rounded-lg overflow-hidden bg-stone-50">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="p-2 hover:bg-stone-200 transition-colors text-stone-700"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-mono text-sm font-semibold text-stone-900">
                        {quantity}
                      </span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="p-2 hover:bg-stone-200 transition-colors text-stone-700"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={handleAdd}
                    className={`w-full py-3 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      added
                        ? 'bg-emerald-700 text-white'
                        : 'bg-stone-900 hover:bg-stone-800 text-white shadow-sm'
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>¡Agregado a la lista!</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4" />
                        <span>Agregar al pedido ({quantity})</span>
                      </>
                    )}
                  </button>
                </>
              ) : null}

              {/* Botón secundario para consultar directo a WhatsApp */}
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl text-xs font-medium flex items-center justify-center gap-2 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Preguntarle a Marisa por este producto</span>
              </a>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
