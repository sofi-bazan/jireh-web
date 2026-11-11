import React from 'react';
import { ShoppingBag, Lock, Database } from 'lucide-react';

export function Navbar({ cartCount, onOpenCart, onOpenAdmin, mongoStatus }) {
  return (
    <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-8">
        
        {/* Zona 1: Nombre de la Marca */}
        <a 
          href="#inicio" 
          className="font-serif text-2xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 hover:text-amber-800 transition-colors"
        >
          Jireh Regalería
        </a>

        {/* Zona 2: Enlaces de Navegación */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600">
          <a 
            href="#catalogo" 
            className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
          >
            Catálogo
          </a>
          <a 
            href="#destacados" 
            className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
          >
            Destacados
          </a>
          <a 
            href="#como-pedir" 
            className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
          >
            Cómo Pedir
          </a>
          <a 
            href="#nosotros" 
            className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
          >
            Nosotros
          </a>
        </nav>

        {/* Zona 3: Acciones - Bolsa de Pedido & Admin */}
        <div className="flex items-center gap-3 shrink-0">
          
          {/* Indicador de MongoDB */}
          <button
            onClick={onOpenAdmin}
            title={mongoStatus?.message || "Ver estado de base de datos"}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-3.5 h-3.5 text-stone-500" />
            <span className="font-mono text-[11px]">
              {mongoStatus?.status === 'connected' ? 'MongoDB Conectado' : 'Configurar DB'}
            </span>
          </button>

          {/* Botón Administración */}
          <button
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            title="Panel de Administración para Marisa López"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Administración</span>
          </button>

          {/* Botón Principal: Bolsa de Pedidos */}
          <button
            onClick={onOpenCart}
            className="relative inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-800 hover:bg-amber-900 rounded-lg shadow-sm transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Mi Pedido</span>
            {cartCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[11px] font-bold font-mono bg-white text-amber-900 rounded-full">
                {cartCount}
              </span>
            )}
          </button>

        </div>

      </div>
    </header>
  );
}
