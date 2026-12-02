import React from 'react';
import { ExternalLink, ShieldCheck, Sparkles } from 'lucide-react';
import { STORE_LINKS } from '../data/catalog';

interface OriflameSectionProps {
  onOpenBienestometro: () => void;
}

const BENEFIT_ICONS = [
  {
    src: 'https://lh3.googleusercontent.com/d/10EvqlVb37ETqkIJcycG-5Pt-LI05lC-c',
    alt: '20% de descuento en tu primera compra Oriflame',
  },
  {
    src: 'https://lh3.googleusercontent.com/d/1kK4NnlgrA9MpFEXTjrAU27sV5zTAceXS',
    alt: '20% Cashback en tus compras Oriflame',
  },
  {
    src: 'https://lh3.googleusercontent.com/d/1Jk1subIjPLlF5SYlMPqwqsMCnfrGvq-X',
    alt: 'Envío gratis comprando 1 oferta seleccionada',
  },
] as const;

export const OriflameSection: React.FC<OriflameSectionProps> = ({
  onOpenBienestometro,
}) => {
  return (
    <section
      id="belleza-oriflame"
      aria-labelledby="oriflame-kintsugi-title"
      className="mb-10 sm:mb-12"
    >
      <div
        className="relative rounded-2xl overflow-hidden px-6 py-8 sm:px-8 sm:py-11 border-[1.5px] border-transparent shadow-[0_20px_48px_-24px_rgba(181,101,96,0.3)]"
        style={{
          background:
            'linear-gradient(155deg, #FDF9F6 0%, #FBEDE4 50%, #F7E1DA 100%) padding-box, linear-gradient(135deg, #E6C994 0%, #D3AB6D 48%, #EBD3A4 100%) border-box',
        }}
      >
        {/* Distribución horizontal apilada en una sola columna centrada */}
        <div className="relative z-10 max-w-5xl mx-auto text-center flex flex-col items-center">
          {/* Encabezado superior */}
          <p className="font-serif italic text-lg sm:text-xl font-medium text-[#9D5D56] mb-3">
            Belleza &amp; Cuidado Personal
          </p>

          {/* Titular principal centrado en una sola línea en escritorio */}
          <h2
            id="oriflame-kintsugi-title"
            className="font-serif text-2xl sm:text-3xl lg:text-[2.15rem] lg:whitespace-nowrap font-semibold text-[#3B2A28] leading-snug mb-3.5"
          >
            Si siempre estás para todos… ¿en qué momento estás para ti?
          </h2>

          {/* Invitación corta debajo del titular */}
          <p className="text-sm sm:text-base text-[#57413D] leading-relaxed max-w-2xl mx-auto mb-5">
            Tómate 1 minuto para escucharte, descubre qué necesita hoy tu bienestar y recibe un
            regalo pensado para ti.
          </p>

          {/* Texto pequeño justo arriba del botón */}
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#8F4E48] mb-2">
            Entra aquí ↓
          </p>

          {/* Botón protagonista en tono rosa oro / dorado */}
          <button
            type="button"
            onClick={onOpenBienestometro}
            className="inline-flex items-center justify-center gap-2.5 px-9 py-4 rounded-xl text-sm sm:text-base font-bold tracking-[0.16em] text-white cursor-pointer whitespace-nowrap border border-[#ECD2A0]/70 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48]"
            style={{
              background:
                'linear-gradient(135deg, #C98276 0%, #B56560 45%, #C99A5B 100%)',
              boxShadow:
                '0 12px 28px -10px rgba(181, 101, 96, 0.55), inset 0 1px 0 rgba(255, 248, 240, 0.6)',
            }}
          >
            <Sparkles className="w-4 h-4 shrink-0 text-[#FFF4DC]" aria-hidden="true" />
            <span>BIENESTÓMETRO</span>
          </button>

          {/* Línea divisoria horizontal limpia con detalle romboidal dorado en el centro */}
          <div
            className="w-full max-w-3xl my-8 flex items-center justify-center gap-3.5"
            aria-hidden="true"
          >
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#D7B272]/80 to-[#C9A15D]" />
            <span className="w-2.5 h-2.5 rotate-45 bg-[#D4AE6E] border border-[#F6E6C6] shrink-0" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#D7B272]/80 to-[#C9A15D]" />
          </div>

          {/* Mensaje dividido en 3 líneas potentes con aire */}
          <div className="max-w-3xl mx-auto mb-9 space-y-4">
            <p className="font-serif text-xl sm:text-2xl md:text-[1.6rem] font-semibold text-[#3B2A28] leading-snug [text-wrap:balance]">
              En Kichi creemos que tu bienestar y belleza no son un lujo, son tu derecho cada día.
            </p>
            <p className="font-serif italic text-lg sm:text-xl md:text-[1.4rem] font-medium text-[#8F4E48] leading-snug [text-wrap:balance]">
              Te invitamos a ocupar el primer lugar de tu lista de prioridades.
            </p>
            <p className="text-sm sm:text-base text-[#6E5854] leading-relaxed max-w-2xl mx-auto pt-1">
              Por eso tenemos las mejores recomendaciones de cuidado personal y cosmética europea
              para ti con beneficios imperdibles:
            </p>
          </div>

          {/* Fila horizontal limpia con los 3 íconos grandes + código promocional + botón único */}
          <div className="w-full flex flex-col lg:flex-row items-center justify-center gap-5 xl:gap-6 mb-8">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-4 sm:gap-5">
              {BENEFIT_ICONS.map((item) => (
                <div
                  key={item.src}
                  className="flex items-center justify-center shrink-0"
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    referrerPolicy="no-referrer"
                    className="h-28 xl:h-32 w-auto object-contain mix-blend-multiply"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 shrink-0">
              <span className="text-sm font-semibold text-[#6E3E3A] whitespace-nowrap">
                Usa nuestro código promocional →
              </span>

              <a
                href={STORE_LINKS.oriflameStore}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-rose-gold inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8F4E48]"
              >
                <span>Ir a la tienda Oriflame</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Recuadro de advertencia bien visible y elegante */}
          <div className="w-full max-w-3xl rounded-xl bg-[#FBF2D8]/85 border border-[#DFC68B] px-5 py-4 text-xs sm:text-sm leading-relaxed text-[#4F3C23]">
            <div className="flex items-center justify-center gap-2.5">
              <ShieldCheck
                className="w-4 h-4 text-[#8F6827] shrink-0 hidden sm:inline-block"
                aria-hidden="true"
              />
              <p>
                ⚠️ <strong className="font-semibold text-[#3B2A28]">Verificación importante:</strong>{' '}
                Antes de finalizar tu registro, asegúrate de que en pantalla aparezca el mensaje:{' '}
                <strong className="font-semibold text-[#3B2A28]">
                  «{STORE_LINKS.oriflameSponsorText}»
                </strong>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
