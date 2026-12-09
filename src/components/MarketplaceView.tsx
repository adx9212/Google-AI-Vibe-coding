import { useMemo, useState } from 'react';
import { ArrowRight, Ruler, Search, ShieldCheck, Star } from 'lucide-react';
import { MEDIA_ASSETS } from '../data/catalog';
import { computeGarmentFit } from '../lib/sizing';
import {
  FitProfile,
  formatCOP,
  GARMENT_CATEGORIES,
  GarmentCategory,
  GarmentItem,
  PLUS_SIZES,
  PlusSize,
  ReviewItem,
} from '../types';
import { EditorialImage } from './EditorialImage';

interface MarketplaceViewProps {
  garments: GarmentItem[];
  fitProfile: FitProfile | null;
  reviews: ReviewItem[];
  loading: boolean;
  onSelectGarment: (garment: GarmentItem) => void;
  onGoToSizing: () => void;
  onGoToSell: () => void;
  onGoToCommunity: () => void;
}

export function MarketplaceView({
  garments,
  fitProfile,
  reviews,
  loading,
  onSelectGarment,
  onGoToSizing,
  onGoToSell,
  onGoToCommunity,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Todas' | GarmentCategory>('Todas');
  const [selectedSize, setSelectedSize] = useState<'Todas' | PlusSize>('Todas');
  const [bestFitOnly, setBestFitOnly] = useState(false);

  const enrichedGarments = useMemo(() => {
    return garments
      .filter((g) => g.status === 'available')
      .map((garment) => ({
        garment,
        fit: computeGarmentFit(fitProfile, garment),
      }))
      .filter(({ garment, fit }) => {
        if (selectedCategory !== 'Todas' && garment.category !== selectedCategory) {
          return false;
        }
        if (selectedSize !== 'Todas' && garment.size !== selectedSize) {
          return false;
        }
        if (bestFitOnly && fit && fit.score < 84) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            garment.title.toLowerCase().includes(q) ||
            garment.brand.toLowerCase().includes(q) ||
            garment.category.toLowerCase().includes(q) ||
            garment.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (bestFitOnly && a.fit && b.fit) {
          return b.fit.score - a.fit.score;
        }
        return (b.garment.createdAt || '').localeCompare(a.garment.createdAt || '');
      });
  }, [garments, fitProfile, selectedCategory, selectedSize, bestFitOnly, searchQuery]);

  return (
    <div className="space-y-20 pb-20">
      {/* Sección 1: Hero Editorial equilibrado en 2 columnas */}
      <section className="max-w-[1280px] mx-auto px-6 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2 space-y-8">
            <div className="space-y-5">
              <p className="text-xs font-medium text-[#6B2142]">
                Moda Circular Plus Size · Envíos a toda Colombia
              </p>
              <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-[#161514] leading-[1.08] tracking-tight">
                Prendas pre-amadas pensadas para celebrar tus curvas
              </h1>
              <p className="text-base text-[#57534E] leading-relaxed max-w-prose">
                Compra y vende ropa plus size de segunda mano en tallas 1X a 5X con medidas reales verificadas, recomendación personalizada de calce y una comunidad que celebra el estilo sin etiquetas.
              </p>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href="#catalogo"
                  className="px-6 py-3.5 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <span>Explorar catálogo</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={onGoToSizing}
                  className="text-sm font-semibold text-[#161514] hover:text-[#6B2142] underline underline-offset-4 transition-colors whitespace-nowrap"
                >
                  Descubrir mi talla ideal
                </button>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#E5E3DD] text-xs">
                <div>
                  <span className="font-semibold text-[#161514] block tabular-nums">
                    1X a 5X
                  </span>
                  <span className="text-[#57534E]">Tallas reales 14–32</span>
                </div>
                <div>
                  <span className="font-semibold text-[#161514] block">
                    Pago protegido
                  </span>
                  <span className="text-[#57534E]">PSE, Nequi y tarjeta</span>
                </div>
                <div>
                  <span className="font-semibold text-[#161514] block">
                    85% para ti
                  </span>
                  <span className="text-[#57534E]">Al vender tu clóset</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full rounded-2xl overflow-hidden bg-[#F3F2EF]">
              <img
                src={MEDIA_ASSETS.heroEditorial}
                alt="Dos mujeres curvy sonriendo en el showroom curado de El Closet de Juli"
                referrerPolicy="no-referrer"
                className="w-full h-full min-h-[340px] lg:min-h-[480px] object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Sección 2: Catálogo Pre-Amado con Filtros y Recomendador */}
      <section id="catalogo" className="max-w-[1280px] mx-auto px-6 space-y-8">
        {/* Barra contextual de perfil de talla */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 px-5 bg-white border border-[#E5E3DD] rounded-xl">
          <div className="flex items-start sm:items-center gap-3 text-sm">
            <Ruler className="w-4 h-4 text-[#6B2142] shrink-0 mt-0.5 sm:mt-0" />
            {fitProfile ? (
              <p className="text-[#161514] text-xs sm:text-sm tabular-nums">
                <span className="font-semibold">Perfil activo ({fitProfile.usualSize}):</span>{' '}
                Busto {fitProfile.bustCm} cm · Cintura {fitProfile.waistCm} cm · Cadera {fitProfile.hipsCm} cm — mostrando afinidad personalizada en cada prenda.
              </p>
            ) : (
              <p className="text-[#57534E] text-xs sm:text-sm">
                Activa tu perfil de medidas en 30 segundos y descubre qué prendas te quedarán perfectas sin adivinar la talla.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onGoToSizing}
            className="text-xs font-semibold text-[#6B2142] hover:text-[#541833] underline underline-offset-4 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {fitProfile ? 'Ajustar medidas' : 'Personalizar mi talla'}
          </button>
        </div>

        {/* Filtros limpios y buscador */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F3F2EF] rounded-xl">
              {(['Todas', ...GARMENT_CATEGORIES] as ('Todas' | GarmentCategory)[]).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-white text-[#161514] shadow-sm'
                        : 'text-[#57534E] hover:text-[#161514]'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#57534E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar prenda, marca o tela..."
                aria-label="Buscar prendas"
                className="w-full pl-10 pr-4 py-2.5 text-xs bg-white border border-[#E5E3DD] rounded-xl text-[#161514] focus:outline-none focus:border-[#6B2142]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#57534E] mr-1">Talla:</span>
              {(['Todas', ...PLUS_SIZES] as ('Todas' | PlusSize)[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    selectedSize === s
                      ? 'bg-[#161514] text-white'
                      : 'bg-white border border-[#E5E3DD] text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-4">
              {fitProfile && (
                <label className="inline-flex items-center gap-2 cursor-pointer text-[#161514] font-medium">
                  <input
                    type="checkbox"
                    checked={bestFitOnly}
                    onChange={(e) => setBestFitOnly(e.target.checked)}
                    className="rounded accent-[#6B2142]"
                  />
                  <span>Solo alta afinidad (+84%)</span>
                </label>
              )}
              <span className="text-[#57534E] tabular-nums">
                {enrichedGarments.length} prenda{enrichedGarments.length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </div>

        {/* Cuadrícula de productos 3 columnas */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[3/4] bg-[#F3F2EF]" />
                <div className="p-5 space-y-2">
                  <div className="h-3 w-1/2 bg-[#F3F2EF] rounded" />
                  <div className="h-4 w-3/4 bg-[#F3F2EF] rounded" />
                  <div className="h-4 w-1/3 bg-[#F3F2EF] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : enrichedGarments.length === 0 ? (
          <div className="bg-white border border-[#E5E3DD] rounded-2xl p-12 text-center space-y-3">
            <h3 className="font-editorial text-2xl font-semibold text-[#161514]">
              No encontramos prendas con ese filtro
            </h3>
            <p className="text-sm text-[#57534E]">
              Prueba ampliando la talla o categoría para descubrir nuevas piezas curadas.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Todas');
                setSelectedSize('Todas');
                setSearchQuery('');
                setBestFitOnly(false);
              }}
              className="mt-2 px-5 py-2.5 text-xs font-semibold bg-[#161514] text-white rounded-xl hover:bg-[#6B2142] transition-colors"
            >
              Ver todo el catálogo
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {enrichedGarments.map(({ garment, fit }) => (
              <article
                key={garment.id}
                className="group bg-white border border-[#E5E3DD] rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectGarment(garment)}
                  className="text-left flex-1 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2142]"
                >
                  <EditorialImage
                    src={garment.imageUrl}
                    alt={garment.title}
                    title={garment.title}
                    aspectClass="aspect-[3/4]"
                  />

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#57534E] truncate">
                        {garment.brand} · Talla {garment.size} · {garment.condition}
                      </p>
                      <h3 className="font-sans text-base font-semibold text-[#161514] leading-snug line-clamp-2 group-hover:text-[#6B2142] transition-colors">
                        {garment.title}
                      </h3>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-[#E5E3DD]/70">
                      <div className="flex items-baseline justify-between gap-2 tabular-nums">
                        <div className="flex items-baseline gap-2">
                          <span className="text-[15px] font-semibold text-[#161514]">
                            {formatCOP(garment.price)}
                          </span>
                          {garment.originalPrice > garment.price && (
                            <span className="text-xs text-[#57534E] line-through">
                              {formatCOP(garment.originalPrice)}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-[#57534E]">
                          {garment.sellerCity || 'Colombia'}
                        </span>
                      </div>

                      {fit && (
                        <p className="text-xs font-medium text-[#6B2142] tabular-nums">
                          {fit.score}% de afinidad · {fit.verdict}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Sección 3: Reseñas verificadas y puente a Comunidad / Vender */}
      <section className="max-w-[1280px] mx-auto px-6 pt-8 border-t border-[#E5E3DD] space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#6B2142]">
              Voces reales · Compradoras verificadas
            </p>
            <h2 className="font-editorial text-3xl font-semibold text-[#161514]">
              Lo que dice nuestra comunidad sobre el calce y la experiencia
            </h2>
          </div>
          <div className="flex items-center gap-6 text-sm font-semibold">
            <button
              type="button"
              onClick={onGoToCommunity}
              className="text-[#161514] hover:text-[#6B2142] underline underline-offset-4 whitespace-nowrap"
            >
              Ir a la Comunidad
            </button>
            <button
              type="button"
              onClick={onGoToSell}
              className="text-[#6B2142] hover:text-[#541833] underline underline-offset-4 whitespace-nowrap"
            >
              Vender mis prendas
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.slice(0, 3).map((rev) => (
            <article
              key={rev.id}
              className="bg-white border border-[#E5E3DD] rounded-2xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#57534E]">
                  <span className="font-medium text-[#6B2142]">
                    {rev.fitFeedback === 'true_to_size'
                      ? 'Calce fiel a la talla'
                      : rev.fitFeedback === 'runs_small'
                        ? 'Talla pequeña'
                        : 'Talla amplia'}
                  </span>
                  <div className="flex items-center gap-0.5 text-[#6B2142]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-[#161514] leading-relaxed">
                  “{rev.comment}”
                </p>
              </div>
              <div className="pt-3 border-t border-[#E5E3DD] text-xs text-[#57534E]">
                <span className="font-semibold text-[#161514]">{rev.authorName}</span>
                <span> · Talla {rev.authorSize} · {rev.targetTitle}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="bg-white border border-[#E5E3DD] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <ShieldCheck className="w-6 h-6 text-[#6B2142] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-editorial text-xl font-semibold text-[#161514]">
                Garantía El Closet de Juli en cada envío
              </h3>
              <p className="text-sm text-[#57534E] leading-relaxed">
                Cada prenda incluye medidas reales en centímetros y respaldo de devolución si no coincide con la descripción. Envíos asegurados a Bogotá, Medellín, Cali, Barranquilla y todo el país.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToSell}
            className="px-5 py-3 text-sm font-semibold bg-[#161514] text-white rounded-xl hover:bg-[#6B2142] transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            Publicar mi primera prenda
          </button>
        </div>
      </section>
    </div>
  );
}
