import React, { useState } from 'react';
import { Plus, Check, Eye, PackageX, Sparkles } from 'lucide-react';

export function ProductCard({ product, onSelect, onAddToCart, isInCart }) {
  const [imageError, setImageError] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const handleAdd = (e) => {
    e.stopPropagation();
    if (!product.available) return;
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  // Formato de moneda argentina
  const formattedPrice = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(product.price);

  return (
    <div
      onClick={() => onSelect(product)}
      className="group flex flex-col bg-white rounded-xl border border-stone-200 overflow-hidden hover:border-stone-300 hover:shadow-md transition-all duration-200 cursor-pointer text-left"
    >
      {/* Contenedor de Imagen */}
      <div className="relative aspect-[4/3] bg-stone-100 overflow-hidden">
        {!imageError && product.image ? (
          <img
            src={product.image}
            alt={product.name}
            onError={() => setImageError(true)}
            referrerPolicy="no-referrer"
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-stone-100 to-amber-50/50 text-stone-400">
            <Sparkles className="w-8 h-8 text-amber-700/40 mb-2" />
            <span className="font-serif text-xs text-stone-600 text-center font-medium line-clamp-2">
              {product.name}
            </span>
          </div>
        )}

        {/* Estado de stock o etiqueta */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
          {!product.available ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-stone-900/85 text-white backdrop-blur-sm rounded">
              <PackageX className="w-3 h-3 text-rose-300" />
              Agotado
            </span>
          ) : product.tag ? (
            <span className="px-2 py-0.5 text-[11px] font-medium bg-amber-900/80 text-white backdrop-blur-sm rounded">
              {product.tag}
            </span>
          ) : null}
        </div>

        {/* Ver detalle botón flotante */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(product);
          }}
          className="absolute bottom-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition-opacity p-2 bg-white/90 hover:bg-white text-stone-700 rounded-lg shadow-sm backdrop-blur-sm"
          title="Ver ficha completa"
          aria-label={`Ver detalles de ${product.name}`}
        >
          <Eye className="w-4 h-4" />
        </button>
      </div>

      {/* Contenido y Metadata */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-stone-500 mb-1">
            <span className="capitalize">{product.category}</span>
            <span aria-hidden="true">·</span>
            <span className={product.available ? "text-emerald-700 font-medium" : "text-stone-400"}>
              {product.available ? 'En stock' : 'Consultar'}
            </span>
          </div>

          <h3 className="font-medium text-stone-900 text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-amber-900 transition-colors mb-1.5">
            {product.name}
          </h3>

          <p className="text-xs text-stone-500 line-clamp-2 mb-3">
            {product.description}
          </p>
        </div>

        {/* Fila de Precio y Acción */}
        <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-2 mt-auto">
          <div>
            <span className="text-xs text-stone-400 block -mb-0.5">Precio</span>
            <span className="text-base sm:text-lg font-bold font-mono text-stone-900 tabular-nums">
              {formattedPrice}
            </span>
          </div>

          <button
            onClick={handleAdd}
            disabled={!product.available}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              !product.available
                ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                : justAdded
                ? 'bg-emerald-700 text-white'
                : isInCart
                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                : 'bg-stone-900 hover:bg-stone-800 text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Agregado</span>
              </>
            ) : isInCart ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>En mi lista</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
