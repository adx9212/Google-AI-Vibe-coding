import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Ruler, ShieldCheck, Star, X } from 'lucide-react';
import { computeGarmentFit, formatMeasurement } from '../lib/sizing';
import {
  FitFeedback,
  FitProfile,
  formatCOP,
  GarmentItem,
  PLUS_SIZES,
  PlusSize,
  ReviewItem,
} from '../types';
import { EditorialImage } from './EditorialImage';

interface ProductDetailModalProps {
  garment: GarmentItem;
  fitProfile: FitProfile | null;
  reviews: ReviewItem[];
  inBag: boolean;
  user: User | null;
  onClose: () => void;
  onAddToBag: (garment: GarmentItem) => void;
  onGoToSizing: () => void;
  onSignIn: () => void;
  onSubmitReview: (data: {
    targetId: string;
    targetTitle: string;
    rating: number;
    fitFeedback: FitFeedback;
    authorSize: PlusSize;
    comment: string;
  }) => Promise<void>;
}

const STRETCH_LABELS = {
  none: 'Sin elasticidad (tela firme)',
  medium: 'Elasticidad media',
  high: 'Alta elasticidad',
} as const;

const FIT_FEEDBACK_LABELS: Record<FitFeedback, string> = {
  runs_small: 'Talla pequeña',
  true_to_size: 'Talla fiel',
  runs_large: 'Talla amplia',
};

export function ProductDetailModal({
  garment,
  fitProfile,
  reviews,
  inBag,
  user,
  onClose,
  onAddToBag,
  onGoToSizing,
  onSignIn,
  onSubmitReview,
}: ProductDetailModalProps) {
  const fitMatch = computeGarmentFit(fitProfile, garment);
  const unit = fitProfile?.unit || 'cm';
  const savingsPercent = Math.max(
    0,
    Math.round(((garment.originalPrice - garment.price) / garment.originalPrice) * 100)
  );

  const [rating, setRating] = useState(5);
  const [fitFeedback, setFitFeedback] = useState<FitFeedback>('true_to_size');
  const [authorSize, setAuthorSize] = useState<PlusSize>(
    fitProfile?.usualSize || garment.size
  );
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  const itemReviews = reviews.filter((r) => r.targetId === garment.id);
  const avgRating =
    itemReviews.length > 0
      ? (
          itemReviews.reduce((acc, r) => acc + r.rating, 0) / itemReviews.length
        ).toFixed(1)
      : (garment.sellerRating || 4.9).toFixed(1);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (comment.trim().length < 6) {
      setReviewError('Cuéntanos un poco más sobre el calce o la tela (mínimo 6 caracteres).');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitReview({
        targetId: garment.id,
        targetTitle: garment.title,
        rating,
        fitFeedback,
        authorSize,
        comment: comment.trim(),
      });
      setComment('');
      setReviewSuccess(true);
    } catch {
      setReviewError('No pudimos guardar tu reseña en este momento. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161514]/60 backdrop-blur-[2px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={garment.title}
    >
      <div className="min-h-screen px-4 py-8 flex items-start justify-center">
        <div className="relative w-full max-w-5xl bg-[#FAFAF8] border border-[#E5E3DD] rounded-2xl overflow-hidden shadow-2xl">
          {/* Barra superior del modal */}
          <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-[#E5E3DD]">
            <div className="flex items-center gap-2 text-xs text-[#57534E]">
              <span>{garment.category}</span>
              <span aria-hidden="true">·</span>
              <span>{garment.brand}</span>
              <span aria-hidden="true">·</span>
              <span>Talla {garment.size}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle de prenda"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-[#57534E] hover:text-[#161514] hover:bg-[#F3F2EF] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Módulo de compra contiguo (Galería izquierda + Compra y calce derecha) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 lg:p-10 bg-white">
            <div className="lg:col-span-6 space-y-4">
              <EditorialImage
                src={garment.imageUrl}
                alt={garment.title}
                title={garment.title}
                aspectClass="aspect-[3/4]"
                className="rounded-xl"
              />
              <div className="flex items-center justify-between pt-2 text-sm text-[#57534E] border-t border-[#E5E3DD]">
                <div>
                  <span className="text-[#161514] font-medium">
                    Clóset de {garment.sellerName}
                  </span>
                  {garment.sellerCity && (
                    <span> · {garment.sellerCity}</span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 tabular-nums text-[#161514] font-medium">
                  <Star className="w-4 h-4 fill-[#6B2142] text-[#6B2142]" />
                  <span>{avgRating}</span>
                  <span className="text-[#57534E] font-normal">
                    ({itemReviews.length || 1} reseña{(itemReviews.length || 1) > 1 ? 's' : ''})
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div>
                  <p className="text-xs text-[#57534E] tracking-wide">
                    {garment.brand} · {garment.condition}
                  </p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#161514] mt-1.5 leading-snug">
                    {garment.title}
                  </h2>
                </div>

                {/* Precio en COP */}
                <div className="flex items-baseline gap-3 tabular-nums">
                  <span className="text-2xl font-semibold text-[#161514]">
                    {formatCOP(garment.price)} COP
                  </span>
                  <span className="text-sm text-[#57534E] line-through">
                    {formatCOP(garment.originalPrice)}
                  </span>
                  {savingsPercent > 0 && (
                    <span className="text-xs font-medium text-[#6B2142]">
                      Ahorras {savingsPercent}%
                    </span>
                  )}
                </div>

                <p className="text-sm text-[#57534E] leading-relaxed">
                  {garment.description}
                </p>

                {/* Recomendación personalizada de talla */}
                <div className="p-5 rounded-xl bg-[#FAFAF8] border border-[#E5E3DD] space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#161514]">
                      <Ruler className="w-4 h-4 text-[#6B2142]" />
                      <span>Recomendación de Talla</span>
                    </div>
                    {fitMatch ? (
                      <span className="text-xs font-semibold text-[#6B2142] tabular-nums">
                        {fitMatch.score}% de afinidad · {fitMatch.verdict}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onGoToSizing();
                        }}
                        className="text-xs font-semibold text-[#6B2142] underline underline-offset-4 hover:text-[#541833]"
                      >
                        Configurar mis medidas
                      </button>
                    )}
                  </div>

                  {fitMatch ? (
                    <>
                      <p className="text-xs text-[#57534E] leading-relaxed">
                        {fitMatch.summary}
                      </p>
                      <div className="grid grid-cols-3 gap-3 pt-1">
                        {fitMatch.details.map((d) => (
                          <div key={d.area} className="text-xs space-y-0.5">
                            <div className="text-[#57534E]">{d.area}</div>
                            <div className="font-mono font-medium text-[#161514] tabular-nums">
                              {d.easeCm >= 0 ? `+${Math.round(d.easeCm)}` : Math.round(d.easeCm)} cm
                            </div>
                            <div className="text-[11px] text-[#57534E] leading-tight">
                              {d.note}
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Guarda tu contorno de busto, cintura y cadera en Mi Talla para saber exactamente cómo caerá esta prenda en tu cuerpo.
                    </p>
                  )}
                </div>

                {/* Medidas exactas de la prenda */}
                <div className="space-y-2.5 pt-1">
                  <h3 className="font-sans text-xs font-semibold text-[#161514]">
                    Medidas exactas de la prenda · Talla {garment.size}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-y border-[#E5E3DD] py-3 tabular-nums">
                    <div>
                      <span className="text-[#57534E] block">Busto</span>
                      <span className="font-medium text-[#161514]">
                        {formatMeasurement(garment.bustCm, unit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#57534E] block">Cintura</span>
                      <span className="font-medium text-[#161514]">
                        {formatMeasurement(garment.waistCm, unit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#57534E] block">Cadera</span>
                      <span className="font-medium text-[#161514]">
                        {formatMeasurement(garment.hipsCm, unit)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#57534E] block">Elasticidad</span>
                      <span className="font-medium text-[#161514]">
                        {STRETCH_LABELS[garment.stretch]}
                      </span>
                    </div>
                  </div>
                  {garment.fitNote && (
                    <p className="text-xs text-[#57534E]">
                      Nota de calce: {garment.fitNote}
                    </p>
                  )}
                </div>
              </div>

              {/* Botón de compra y garantía */}
              <div className="space-y-3 pt-4 border-t border-[#E5E3DD]">
                <button
                  type="button"
                  onClick={() => onAddToBag(garment)}
                  disabled={inBag}
                  className={`w-full py-3.5 px-6 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                    inBag
                      ? 'bg-[#F3F2EF] text-[#161514] cursor-default'
                      : 'bg-[#6B2142] text-white hover:bg-[#541833]'
                  }`}
                >
                  {inBag ? (
                    <>
                      <Check className="w-4 h-4 text-[#6B2142]" />
                      <span>Ya está en tu bolsa</span>
                    </>
                  ) : (
                    <span>Agregar a la bolsa — {formatCOP(garment.price)}</span>
                  )}
                </button>
                <div className="flex items-center gap-2 text-xs text-[#57534E]">
                  <ShieldCheck className="w-4 h-4 text-[#6B2142] shrink-0" />
                  <span>
                    Compra protegida en Colombia: devolución garantizada si las medidas o el estado no coinciden.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Reseñas de calce y comunidad */}
          <div className="p-6 lg:p-10 border-t border-[#E5E3DD] bg-[#FAFAF8] grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-5">
              <h3 className="font-editorial text-xl font-semibold text-[#161514]">
                Reseñas de calce y experiencia
              </h3>
              {itemReviews.length === 0 ? (
                <p className="text-sm text-[#57534E]">
                  Aún no hay reseñas específicas para esta prenda. Sé la primera en compartir cómo calza esta marca o vendedora.
                </p>
              ) : (
                <div className="divide-y divide-[#E5E3DD]">
                  {itemReviews.map((rev) => (
                    <article key={rev.id} className="py-4 first:pt-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#161514]">
                            {rev.authorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Usa talla {rev.authorSize}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#6B2142] font-medium">
                            {FIT_FEEDBACK_LABELS[rev.fitFeedback]}
                          </span>
                        </div>
                        <div className="flex items-center gap-0.5 text-[#6B2142]">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-[#161514] leading-relaxed">
                        {rev.comment}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E5E3DD] rounded-xl p-5 space-y-4">
                <h4 className="font-sans text-sm font-semibold text-[#161514]">
                  Escribir una reseña de calce
                </h4>
                {!user ? (
                  <div className="space-y-3">
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      Inicia sesión para dejar tu reseña verificada y ayudar a otras mujeres a elegir su talla con tranquilidad.
                    </p>
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="px-4 py-2 text-xs font-semibold bg-[#161514] text-white rounded-lg hover:bg-[#6B2142] transition-colors"
                    >
                      Ingresar con Google
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReviewSubmit} className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#57534E]">Calificación</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            aria-label={`${star} estrellas`}
                            className="p-1"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                star <= rating
                                  ? 'fill-[#6B2142] text-[#6B2142]'
                                  : 'text-[#E5E3DD]'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="text-xs text-[#57534E]">¿Cómo talla?</span>
                        <select
                          value={fitFeedback}
                          onChange={(e) => setFitFeedback(e.target.value as FitFeedback)}
                          className="w-full px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                        >
                          <option value="runs_small">Talla pequeña</option>
                          <option value="true_to_size">Talla fiel</option>
                          <option value="runs_large">Talla amplia</option>
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs text-[#57534E]">Tu talla</span>
                        <select
                          value={authorSize}
                          onChange={(e) => setAuthorSize(e.target.value as PlusSize)}
                          className="w-full px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
                        >
                          {PLUS_SIZES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="text-xs text-[#57534E]">Tu experiencia</span>
                      <textarea
                        rows={3}
                        maxLength={600}
                        value={comment}
                        onChange={(e) => {
                          setComment(e.target.value);
                          setReviewSuccess(false);
                        }}
                        placeholder="¿Cómo se sintió la tela, el calce en busto/cadera o la atención?"
                        className="w-full px-3 py-2 text-xs bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
                      />
                    </label>

                    {reviewError && (
                      <p className="text-xs text-[#991B1B]">{reviewError}</p>
                    )}
                    {reviewSuccess && (
                      <p className="text-xs text-[#166534] font-medium">
                        ¡Gracias! Tu reseña ya está publicada.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 text-xs font-semibold bg-[#161514] text-white rounded-lg hover:bg-[#6B2142] disabled:opacity-50 transition-colors"
                    >
                      {submitting ? 'Publicando...' : 'Publicar reseña'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
