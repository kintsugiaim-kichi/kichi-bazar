import React, { useEffect, useState } from 'react';
import { MessageCircle, ExternalLink, Camera } from 'lucide-react';
import { CATEGORIES, ProductItem, STORE_LINKS, formatClp } from '../data/catalog';
import { ProductIllustration } from './ProductIllustration';

interface ProductCardProps {
  product: ProductItem;
  onSelectProduct: (product: ProductItem) => void;
  compactMobile?: boolean;
}

function isCatalogoVigenteCover(product: ProductItem): boolean {
  const normalizedName = product.name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    normalizedName.includes('portada catalogo vigente') ||
    (product.category === 'belleza' && normalizedName.includes('catalogo vigente'))
  );
}

function isNovageOrWellosophyCard(product: ProductItem): boolean {
  const normalizedName = product.name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return (
    product.category === 'belleza' &&
    (normalizedName.includes('novage') || normalizedName.includes('wellosophy'))
  );
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  compactMobile = false,
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [product.imageUrl]);

  const categoryMeta = CATEGORIES.find((c) => c.id === product.category);
  const macaronClasses = categoryMeta
    ? `${categoryMeta.macaronBg} ${categoryMeta.macaronText} ${categoryMeta.macaronBorder}`
    : 'bg-[#FAF3EC] text-[#3B2A28] border-[#E5D3C4]';

  const showImage = Boolean(product.imageUrl) && !imageFailed;
  const isOriflameCatalogCover = isCatalogoVigenteCover(product);
  const isOriflameExternalCard =
    Boolean(product.isOriflameLink) || isNovageOrWellosophyCard(product);

  const imageContent = showImage ? (
    <img
      src={product.imageUrl ?? ''}
      alt={product.name}
      referrerPolicy="no-referrer"
      onError={() => setImageFailed(true)}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  ) : (
    <div
      className={`w-full h-full flex flex-col items-center justify-center relative ${
        compactMobile ? 'p-3 sm:p-6' : 'p-6'
      }`}
    >
      <div className="transform transition-transform duration-200 group-hover:scale-105">
        <ProductIllustration motif={product.motif} />
      </div>

      <div className="mt-2 sm:mt-3 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-medium tracking-wide text-[#8E736D] text-center">
        {!isOriflameExternalCard && (
          <Camera className="w-3.5 h-3.5 text-[#C9A15D] shrink-0" aria-hidden="true" />
        )}
        <span>
          {isOriflameExternalCard
            ? 'Rutinas Oriflame'
            : 'Espacio para foto real · 1:1'}
        </span>
      </div>
    </div>
  );

  const bodyPadding = compactMobile ? 'p-3.5 sm:p-5' : 'p-5';
  const titleSize = compactMobile ? 'text-base sm:text-xl' : 'text-xl';
  const descSize = compactMobile ? 'text-xs sm:text-sm' : 'text-sm';

  if (isOriflameCatalogCover || isOriflameExternalCard) {
    const targetHref = isOriflameCatalogCover
      ? STORE_LINKS.oriflameCatalogUrl
      : STORE_LINKS.oriflameStore;
    const ctaText = isOriflameCatalogCover ? 'Ver catálogo' : 'Ver ofertas';

    return (
      <a
        href={targetHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${product.name} — ${ctaText} en Oriflame`}
        className="group kintsugi-border rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 shadow-[0_8px_24px_-16px_rgba(92,58,49,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B86F68]"
      >
        <div className="relative aspect-square w-full bg-gradient-to-br from-[#FDF8F4] via-[#FBF1EA] to-[#F7E7DF] border-b border-[#E9D4BE] overflow-hidden">
          {imageContent}
        </div>

        <div className={`${bodyPadding} flex-1 flex flex-col`}>
          <div className="mb-2">
            <span
              className={`inline-block px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium border rounded-sm ${macaronClasses}`}
            >
              {product.categoryLabel}
            </span>
          </div>

          <h3
            className={`font-serif ${titleSize} font-semibold text-[#3B2A28] group-hover:text-[#8F4E48] transition-colors leading-snug mb-1.5`}
          >
            {product.name}
          </h3>

          <p className={`${descSize} text-[#6E5854] leading-relaxed mb-4 flex-1`}>
            {product.description}
          </p>

          <div className="kintsugi-divider mb-3 sm:mb-4" aria-hidden="true" />

          <div className="flex items-center justify-center">
            <span
              className={`btn-rose-gold inline-flex items-center gap-1.5 rounded-lg font-semibold text-white whitespace-nowrap shrink-0 ${
                compactMobile
                  ? 'px-3.5 py-2 sm:px-5 sm:py-2.5 text-[11px] sm:text-xs'
                  : 'px-5 py-2.5 text-xs'
              }`}
            >
              <span>{ctaText}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </span>
          </div>
        </div>
      </a>
    );
  }

  return (
    <article className="kintsugi-border rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 shadow-[0_8px_24px_-16px_rgba(92,58,49,0.22)]">
      {/* Espacio cuadrado para foto real */}
      <button
        type="button"
        onClick={() => onSelectProduct(product)}
        className="group relative aspect-square w-full bg-gradient-to-br from-[#FDF8F4] via-[#FBF1EA] to-[#F7E7DF] border-b border-[#E9D4BE] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#B86F68]"
        aria-label={`Ver detalle de ${product.name}`}
      >
        {imageContent}
      </button>

      {/* Contenido de la tarjeta */}
      <div className={`${bodyPadding} flex-1 flex flex-col`}>
        <div className="mb-2">
          <span
            className={`inline-block px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-medium border rounded-sm ${macaronClasses}`}
          >
            {product.categoryLabel}
          </span>
        </div>

        <h3
          className={`font-serif ${titleSize} font-semibold text-[#3B2A28] leading-snug mb-1.5`}
        >
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="text-left hover:text-[#8F4E48] transition-colors cursor-pointer"
          >
            {product.name}
          </button>
        </h3>

        <p className={`${descSize} text-[#6E5854] leading-relaxed mb-4 flex-1`}>
          {product.description}
        </p>

        <div className="kintsugi-divider mb-3 sm:mb-4" aria-hidden="true" />

        <div
          className={`flex ${
            compactMobile
              ? 'flex-col sm:flex-row items-start sm:items-center'
              : 'items-center'
          } justify-between gap-2.5 sm:gap-3`}
        >
          <div>
            {product.priceClp > 0 ? (
              <span
                className={`${
                  compactMobile ? 'text-base sm:text-lg' : 'text-lg'
                } font-semibold text-[#3B2A28] tabular-nums`}
              >
                {formatClp(product.priceClp)}
              </span>
            ) : (
              <span className="text-xs sm:text-sm font-semibold text-[#8F4E48]">
                {product.rawPriceLabel || 'Consultar precio'}
              </span>
            )}
          </div>

          <a
            href={STORE_LINKS.whatsappBusiness}
            target="_blank"
            rel="noopener noreferrer"
            className={`btn-rose-gold inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold text-white whitespace-nowrap shrink-0 ${
              compactMobile
                ? 'w-full sm:w-auto px-3 py-2 sm:px-4 text-[11px] sm:text-xs'
                : 'px-4 py-2 text-xs'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pedir por WhatsApp</span>
          </a>
        </div>
      </div>
    </article>
  );
};
