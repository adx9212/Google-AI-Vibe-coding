import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Trash2 } from 'lucide-react';
import { SELLER_IMAGE_PRESETS } from '../data/catalog';
import {
  formatCOP,
  GARMENT_CATEGORIES,
  GARMENT_CONDITIONS,
  GarmentCategory,
  GarmentCondition,
  GarmentItem,
  PLUS_SIZES,
  PlusSize,
  StretchLevel,
  VALIDATION_LIMITS,
} from '../types';
import { EditorialImage } from './EditorialImage';

interface SellStudioProps {
  user: User | null;
  myListings: GarmentItem[];
  onSignIn: () => void;
  onCreateListing: (data: {
    title: string;
    brand: string;
    category: GarmentCategory;
    size: PlusSize;
    condition: GarmentCondition;
    price: number;
    originalPrice: number;
    description: string;
    imageUrl: string;
    bustCm: number;
    waistCm: number;
    hipsCm: number;
    stretch: StretchLevel;
    fitNote: string;
  }) => Promise<void>;
  onDeleteListing: (id: string) => Promise<void>;
}

const DEFAULT_MEASURES: Record<PlusSize, { bust: number; waist: number; hips: number }> = {
  '1X': { bust: 112, waist: 94, hips: 120 },
  '2X': { bust: 122, waist: 104, hips: 130 },
  '3X': { bust: 132, waist: 114, hips: 140 },
  '4X': { bust: 142, waist: 126, hips: 152 },
  '5X': { bust: 154, waist: 138, hips: 164 },
};

export function SellStudio({
  user,
  myListings,
  onSignIn,
  onCreateListing,
  onDeleteListing,
}: SellStudioProps) {
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('Vestidos');
  const [size, setSize] = useState<PlusSize>('2X');
  const [condition, setCondition] = useState<GarmentCondition>('Como Nuevo');
  const [price, setPrice] = useState(145000);
  const [originalPrice, setOriginalPrice] = useState(360000);
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState<string>(SELLER_IMAGE_PRESETS[0].url);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [bustCm, setBustCm] = useState(122);
  const [waistCm, setWaistCm] = useState(104);
  const [hipsCm, setHipsCm] = useState(130);
  const [stretch, setStretch] = useState<StretchLevel>('medium');
  const [fitNote, setFitNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [publishedSuccess, setPublishedSuccess] = useState(false);

  const activeImage = customImageUrl.trim().startsWith('https://')
    ? customImageUrl.trim()
    : imageUrl;

  const sellerEarnings = Math.round(price * 0.85);
  const platformFee = Math.max(0, price - sellerEarnings);

  const handleSizeChange = (newSize: PlusSize) => {
    setSize(newSize);
    const defaults = DEFAULT_MEASURES[newSize];
    setBustCm(defaults.bust);
    setWaistCm(defaults.waist);
    setHipsCm(defaults.hips);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPublishedSuccess(false);

    if (title.trim().length < 3) {
      setError('Escribe un título descriptivo para tu prenda (mínimo 3 caracteres).');
      return;
    }
    if (brand.trim().length < 1) {
      setError('Indica la marca o taller de la prenda.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Cuéntanos un poco más sobre la tela, caída o estado (mínimo 10 caracteres).');
      return;
    }
    if (price < VALIDATION_LIMITS.minPriceCop) {
      setError(`El precio mínimo de publicación es ${formatCOP(VALIDATION_LIMITS.minPriceCop)} COP.`);
      return;
    }

    setSubmitting(true);
    try {
      await onCreateListing({
        title: title.trim(),
        brand: brand.trim(),
        category,
        size,
        condition,
        price,
        originalPrice: Math.max(price, originalPrice),
        description: description.trim(),
        imageUrl: activeImage,
        bustCm,
        waistCm,
        hipsCm,
        stretch,
        fitNote: fitNote.trim(),
      });
      setTitle('');
      setBrand('');
      setDescription('');
      setFitNote('');
      setCustomImageUrl('');
      setPublishedSuccess(true);
    } catch {
      setError('No pudimos publicar tu prenda en este momento. Revisa los datos e intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-12 space-y-14">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium text-[#6B2142]">
          Moda Circular Plus Size · Colombia
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#161514] leading-tight">
          Dale una segunda vida a tus prendas pre-amadas
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          Publica en menos de dos minutos. Recibes el 85% del valor de venta directamente a tu cuenta bancaria o Nequi cuando la compradora confirma que su prenda llegó perfecta.
        </p>
      </div>

      {!user ? (
        <div className="bg-white border border-[#E5E3DD] rounded-2xl p-8 sm:p-12 max-w-2xl space-y-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#161514]">
            Abre tu clóset en El Closet de Juli
          </h2>
          <p className="text-sm text-[#57534E] leading-relaxed">
            Inicia sesión con tu cuenta de Google para publicar prendas, gestionar tus ventas y recibir pagos protegidos en todo el país.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] transition-colors"
          >
            Ingresar para empezar a vender
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Formulario de publicación */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white border border-[#E5E3DD] rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <h2 className="font-editorial text-xl font-semibold text-[#161514] pb-4 border-b border-[#E5E3DD]">
              Detalles de tu prenda
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="sm:col-span-2 space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">Título de la prenda</span>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.maxTitle}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Vestido midi en lino terracota con botones"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">Marca</span>
                <input
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.maxBrand}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="Ej. Studio F, Ela, Mango Violeta"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">Categoría</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                >
                  {GARMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">Talla Plus Size</span>
                <select
                  value={size}
                  onChange={(e) => handleSizeChange(e.target.value as PlusSize)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                >
                  {PLUS_SIZES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">Estado</span>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as GarmentCondition)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                >
                  {GARMENT_CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Precios y ganancias en COP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E5E3DD]">
              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">
                  Precio de venta (COP)
                </span>
                <input
                  type="number"
                  min={15000}
                  max={5000000}
                  step={5000}
                  value={price}
                  onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                />
              </label>

              <label className="space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">
                  Precio original aproximado (COP)
                </span>
                <input
                  type="number"
                  min={15000}
                  max={10000000}
                  step={5000}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                />
              </label>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAFAF8] px-4 py-3 rounded-lg border border-[#E5E3DD] tabular-nums">
                <span className="text-[#57534E]">
                  Tarifa de curaduría y protección (15%): {formatCOP(platformFee)}
                </span>
                <span className="font-semibold text-[#6B2142]">
                  Tú recibes: {formatCOP(sellerEarnings)} COP
                </span>
              </div>
            </div>

            {/* Medidas exactas para el recomendador */}
            <div className="space-y-3 pt-2 border-t border-[#E5E3DD]">
              <div>
                <h3 className="font-sans text-xs font-semibold text-[#161514]">
                  Medidas exactas de la prenda (cm)
                </h3>
                <p className="text-xs text-[#57534E]">
                  Ayuda a nuestro motor de tallas a recomendar tu prenda a la compradora ideal.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#57534E]">Busto (cm)</span>
                  <input
                    type="number"
                    min={85}
                    max={200}
                    value={bustCm}
                    onChange={(e) => setBustCm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#57534E]">Cintura (cm)</span>
                  <input
                    type="number"
                    min={65}
                    max={185}
                    value={waistCm}
                    onChange={(e) => setWaistCm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#57534E]">Cadera (cm)</span>
                  <input
                    type="number"
                    min={90}
                    max={210}
                    value={hipsCm}
                    onChange={(e) => setHipsCm(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] text-[#57534E]">Elasticidad</span>
                  <select
                    value={stretch}
                    onChange={(e) => setStretch(e.target.value as StretchLevel)}
                    className="w-full px-2.5 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg"
                  >
                    <option value="none">Ninguna</option>
                    <option value="medium">Media</option>
                    <option value="high">Alta</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Descripción y nota de calce */}
            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">
                  Descripción de tela, caída e historia de la prenda
                </span>
                <textarea
                  rows={3}
                  required
                  maxLength={VALIDATION_LIMITS.maxDescription}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe la composición, cuántas veces la usaste y por qué la amarás..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#161514]">
                  Nota corta de calce (opcional)
                </span>
                <input
                  type="text"
                  maxLength={VALIDATION_LIMITS.maxFitNote}
                  value={fitNote}
                  onChange={(e) => setFitNote(e.target.value)}
                  placeholder="Ej. Tiene elástico en la espalda y queda súper cómoda en brazos"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                />
              </label>
            </div>

            {/* Fotografía de la prenda */}
            <div className="space-y-3 pt-2 border-t border-[#E5E3DD]">
              <span className="text-xs font-medium text-[#161514] block">
                Fotografía editorial de referencia o enlace HTTPS propio
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {SELLER_IMAGE_PRESETS.map((preset) => {
                  const selected = imageUrl === preset.url && !customImageUrl.trim();
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setImageUrl(preset.url);
                        setCustomImageUrl('');
                      }}
                      className={`text-left rounded-lg overflow-hidden border transition-all ${
                        selected
                          ? 'border-[#6B2142] ring-2 ring-[#6B2142]/20'
                          : 'border-[#E5E3DD] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[3/4] object-cover object-top"
                      />
                    </button>
                  );
                })}
              </div>
              <input
                type="url"
                maxLength={VALIDATION_LIMITS.maxImageUrl}
                value={customImageUrl}
                onChange={(e) => setCustomImageUrl(e.target.value)}
                placeholder="O pega un enlace HTTPS directo a tu foto (opcional)"
                className="w-full px-3.5 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
              />
            </div>

            {error && <p className="text-xs text-[#991B1B] font-medium">{error}</p>}
            {publishedSuccess && (
              <p className="inline-flex items-center gap-1.5 text-xs text-[#166534] font-medium">
                <Check className="w-4 h-4" />
                ¡Tu prenda ya está publicada en el catálogo de El Closet de Juli!
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-6 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Publicando prenda...' : 'Publicar prenda en el catálogo'}
            </button>
          </form>

          {/* Vista previa en vivo */}
          <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#57534E]">
                Así se verá en la tienda
              </p>
              <div className="bg-white border border-[#E5E3DD] rounded-xl overflow-hidden max-w-sm">
                <EditorialImage
                  src={activeImage}
                  alt={title || 'Vista previa de tu prenda'}
                  title={title || 'Tu prenda pre-amada'}
                  aspectClass="aspect-[3/4]"
                />
                <div className="p-5 space-y-1.5">
                  <p className="text-xs text-[#57534E]">
                    {brand || 'Tu marca'} · Talla {size} · {condition}
                  </p>
                  <h3 className="font-sans text-base font-semibold text-[#161514] line-clamp-1">
                    {title || 'Título de tu prenda'}
                  </h3>
                  <div className="flex items-baseline gap-2 tabular-nums">
                    <span className="text-sm font-semibold text-[#161514]">
                      {formatCOP(price)} COP
                    </span>
                    {originalPrice > price && (
                      <span className="text-xs text-[#57534E] line-through">
                        {formatCOP(originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Mis publicaciones activas */}
            <div className="bg-white border border-[#E5E3DD] rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-editorial text-lg font-semibold text-[#161514]">
                  Tu clóset publicado
                </h3>
                <span className="text-xs text-[#57534E] tabular-nums">
                  {myListings.length} prenda{myListings.length === 1 ? '' : 's'}
                </span>
              </div>

              {myListings.length === 0 ? (
                <p className="text-xs text-[#57534E] leading-relaxed">
                  Aún no has publicado prendas desde tu cuenta. Cuando publiques una, aparecerá aquí para que puedas gestionarla.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E3DD]">
                  {myListings.map((item) => (
                    <div
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#161514] truncate">
                          {item.title}
                        </p>
                        <p className="text-xs text-[#57534E] tabular-nums">
                          Talla {item.size} · {formatCOP(item.price)} ·{' '}
                          {item.status === 'sold' ? 'Vendida' : 'Disponible'}
                        </p>
                      </div>
                      {item.status !== 'sold' && (
                        <button
                          type="button"
                          onClick={() => onDeleteListing(item.id)}
                          aria-label={`Eliminar ${item.title}`}
                          className="p-2 text-[#57534E] hover:text-[#991B1B] rounded-lg hover:bg-[#F3F2EF] transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
