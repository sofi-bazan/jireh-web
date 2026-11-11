import React from 'react';
import { MessageCircle } from 'lucide-react';

export function Footer({ whatsappNumber }) {
  return (
    <footer className="bg-stone-900 text-stone-300 py-12 border-t border-stone-800 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-stone-800">
          
          <div className="md:col-span-5 space-y-3">
            <h3 className="font-serif text-xl font-bold text-white tracking-tight">
              Jireh Regalería
            </h3>
            <p className="text-stone-400 max-w-sm leading-relaxed">
              Venta de artículos y recursos cristianos en Gran Mendoza y Tunuyán. Biblias, libros, mates personalizados, agendas y regalos de bendición.
            </p>
            <p className="text-stone-500 text-[11px]">
              Atención directa y personalizada por Marisa López.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px]">
              Navegación Rápida
            </h4>
            <ul className="space-y-1.5 text-stone-400">
              <li><a href="#inicio" className="hover:text-white transition-colors">Inicio</a></li>
              <li><a href="#catalogo" className="hover:text-white transition-colors">Catálogo de Artículos</a></li>
              <li><a href="#como-pedir" className="hover:text-white transition-colors">Cómo Realizar tu Pedido</a></li>
              <li><a href="#nosotros" className="hover:text-white transition-colors">Sobre Nosotros</a></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[11px]">
              Contacto Directo
            </h4>
            <p className="text-stone-400">
              ¿Tienes dudas o buscas un mate con grabado personalizado especial?
            </p>
            <a
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chatear por WhatsApp</span>
            </a>
          </div>

        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-stone-500 text-[11px]">
          <p>© {new Date().getFullYear()} Jireh Regalería · Mendoza, Argentina. Todos los derechos reservados.</p>
          <p className="inline-flex items-center gap-1">
            <span>Proyecto académico UNCUYO / ITU</span>
            <span aria-hidden="true">·</span>
            <span>Equipo: Sofía Bazán, Milagros Carrillo, Julián Méndez</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
