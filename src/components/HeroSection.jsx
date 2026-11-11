import React from 'react';
import { ArrowDown, MessageCircle, Sparkles } from 'lucide-react';

export function HeroSection({ onExploreCatalog, onOpenCart, whatsappNumber }) {
  return (
    <section id="inicio" className="relative pt-6 pb-14 sm:pt-10 sm:pb-20 border-b border-stone-200 bg-stone-50/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Columna Izquierda: Mensaje y Propuesta de Valor */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-800 mb-3">
              <Sparkles className="w-4 h-4 text-amber-700" />
              <span>Emprendimiento Familiar · Mendoza & Tunuyán</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-stone-900 leading-[1.12] mb-5 [text-wrap:balance]">
              Artículos y regalos que inspiran fe y esperanza
            </h1>

            <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-xl mb-8">
              Encontrá Biblias clásicas y de estudio, devocionales diarios, mates de algarrobo personalizados con versículos, tazas y accesorios para bendecir tu vida o regalar con amor.
            </p>

            {/* CTAs Principales */}
            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                onClick={onExploreCatalog}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg shadow-sm transition-all whitespace-nowrap cursor-pointer"
              >
                <span>Ver Catálogo Completo</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent('¡Hola Marisa! Estuve viendo la tienda online de Jireh Regalería y quisiera hacer una consulta sobre los productos.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-all whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>Consultar por WhatsApp</span>
              </a>
            </div>

            {/* Indicadores claros */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-stone-200 text-stone-600 text-xs">
              <div>
                <p className="font-semibold text-stone-900 text-sm mb-0.5">Catálogo Digital</p>
                <p>Más de 40 artículos seleccionados con fotos y precios actualizados.</p>
              </div>
              <div>
                <p className="font-semibold text-stone-900 text-sm mb-0.5">Sin Intermediarios</p>
                <p>Atención directa con Marisa por WhatsApp para coordinar tu entrega.</p>
              </div>
              <div>
                <p className="font-semibold text-stone-900 text-sm mb-0.5">Mendoza y Tunuyán</p>
                <p>Envíos y puntos de encuentro en el Gran Mendoza y Valle de Uco.</p>
              </div>
            </div>

          </div>

          {/* Columna Derecha: Fotografía */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden shadow-lg border border-stone-200 bg-stone-100 aspect-[4/3] sm:aspect-[16/10] lg:aspect-square">
              <img
                src="/src/assets/images/hero_banner_jireh_1794419262897.jpg"
                alt="Exhibición de artículos de Jireh Regalería: Biblia, mate grabado, taza y agenda"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                loading="eager"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-stone-950/60 via-transparent to-transparent flex items-end p-6">
                <div className="text-white">
                  <p className="text-xs uppercase tracking-wider text-amber-200 font-medium">Librería & Regalería</p>
                  <p className="font-serif text-lg sm:text-xl font-bold">Jireh Regalería Familiar</p>
                </div>
              </div>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
