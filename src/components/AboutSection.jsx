import React from 'react';
import { Heart, MapPin, ShieldCheck } from 'lucide-react';

export function AboutSection({ whatsappNumber }) {
  return (
    <section id="nosotros" className="py-16 sm:py-20 bg-stone-100/60 border-t border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center mb-12">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            <Heart className="w-4 h-4 text-amber-700" />
            <span>Nuestra Historia & Misión</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900 mb-4">
            Sobre Jireh Regalería
          </h2>
          <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
            Somos un emprendimiento familiar nacido en el corazón de Mendoza, dedicado a compartir fe, esperanza y bendición a través de recursos de librería cristiana y regalería personalizada.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-2">
              Atención Personalizada
            </h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Marisa López y su familia atienden cada pedido con cercanía y calidez. Cada mate personalizado y cada dedicatoria se prepara con dedicación para bendecir a quien lo reciba.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-2">
              Gran Mendoza & Valle de Uco
            </h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              Realizamos entregas coordinadas en Gran Mendoza (Capital, Godoy Cruz, Guaymallén, Las Heras) y en Tunuyán. También realizamos envíos a otras localidades a consultar.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800 mb-4">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg font-bold text-stone-900 mb-2">
              Compra Segura & Sin Cuentas
            </h3>
            <p className="text-xs text-stone-500 leading-relaxed">
              No necesitas crear usuarios ni ingresar tarjetas de crédito en la web. Armas tu lista y acuerdas el pago (efectivo, transferencia o alias) de manera directa y transparente.
            </p>
          </div>
        </div>

        {/* Sección "Cómo Pedir" */}
        <div id="como-pedir" className="mt-14 bg-white rounded-2xl p-8 border border-stone-200 shadow-xs">
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900 text-center mb-8">
            ¿Cómo realizar tu pedido en 3 sencillos pasos?
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-full bg-stone-900 text-white font-mono text-sm font-bold flex items-center justify-center mb-3">
                1
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1">Explora el Catálogo</h4>
              <p className="text-xs text-stone-500 max-w-xs">
                Selecciona los artículos que te gusten (Biblias, devocionales, mates) y agrégalos a tu lista de pedido.
              </p>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-full bg-stone-900 text-white font-mono text-sm font-bold flex items-center justify-center mb-3">
                2
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1">Revisa tu Lista</h4>
              <p className="text-xs text-stone-500 max-w-xs">
                En "Mi Pedido" puedes ajustar las cantidades, agregar tu nombre y especificar grabados personalizados para mates.
              </p>
            </div>

            <div className="flex flex-col items-center text-center">
              <div className="w-9 h-9 rounded-full bg-emerald-700 text-white font-mono text-sm font-bold flex items-center justify-center mb-3">
                3
              </div>
              <h4 className="font-semibold text-stone-900 text-sm mb-1">Envía por WhatsApp</h4>
              <p className="text-xs text-stone-500 max-w-xs">
                Presiona "Enviar Pedido a WhatsApp" para abrir el chat con el mensaje formateado y coordinar la entrega con Marisa.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
