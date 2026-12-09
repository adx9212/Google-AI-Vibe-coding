import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Ruler } from 'lucide-react';
import {
  cmToInches,
  computeGarmentFit,
  inchesToCm,
  PLUS_SIZE_CHART,
  recommendBaseSize,
} from '../lib/sizing';
import {
  FitPreference,
  FitProfile,
  formatCOP,
  GarmentItem,
  MeasureUnit,
  PLUS_SIZES,
  PlusSize,
} from '../types';
import { EditorialImage } from './EditorialImage';

interface SizingStudioProps {
  fitProfile: FitProfile | null;
  garments: GarmentItem[];
  user: User | null;
  onSaveProfile: (profile: FitProfile) => Promise<void>;
  onSelectGarment: (garment: GarmentItem) => void;
  onSignIn: () => void;
}

export function SizingStudio({
  fitProfile,
  garments,
  user,
  onSaveProfile,
  onSelectGarment,
  onSignIn,
}: SizingStudioProps) {
  const [unit, setUnit] = useState<MeasureUnit>(fitProfile?.unit || 'cm');
  const [bustCm, setBustCm] = useState<number>(fitProfile?.bustCm || 118);
  const [waistCm, setWaistCm] = useState<number>(fitProfile?.waistCm || 102);
  const [hipsCm, setHipsCm] = useState<number>(fitProfile?.hipsCm || 128);
  const [heightCm, setHeightCm] = useState<number>(fitProfile?.heightCm || 166);
  const [usualSize, setUsualSize] = useState<PlusSize>(fitProfile?.usualSize || '2X');
  const [fitPreference, setFitPreference] = useState<FitPreference>(
    fitProfile?.fitPreference || 'balanced'
  );
  const [styleGoal, setStyleGoal] = useState<string>(
    fitProfile?.styleGoal || 'Definir cintura con comodidad en brazos'
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  const draftProfile: FitProfile = useMemo(
    () => ({
      userId: user?.uid || 'guest',
      displayName: user?.displayName || 'Invitada',
      email: user?.email || 'invitada@elclosetdejuli.co',
      bustCm,
      waistCm,
      hipsCm,
      heightCm,
      usualSize,
      fitPreference,
      styleGoal,
      unit,
    }),
    [user, bustCm, waistCm, hipsCm, heightCm, usualSize, fitPreference, styleGoal, unit]
  );

  const recommendation = useMemo(
    () => recommendBaseSize(draftProfile),
    [draftProfile]
  );

  const topMatches = useMemo(() => {
    return garments
      .filter((g) => g.status === 'available')
      .map((garment) => ({
        garment,
        fit: computeGarmentFit(draftProfile, garment),
      }))
      .sort((a, b) => (b.fit?.score || 0) - (a.fit?.score || 0))
      .slice(0, 3);
  }, [garments, draftProfile]);

  const displayVal = (cm: number) => (unit === 'in' ? cmToInches(cm) : Math.round(cm));

  const handleMeasureChange = (
    raw: string,
    setter: React.Dispatch<React.SetStateAction<number>>,
    minCm: number,
    maxCm: number
  ) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return;
    const cmVal = unit === 'in' ? inchesToCm(parsed) : parsed;
    setter(Math.min(maxCm, Math.max(minCm, cmVal)));
    setSavedBanner(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile(draftProfile);
      setSavedBanner(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-[1280px] mx-auto px-6 py-12 space-y-14">
      {/* Encabezado editorial */}
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium text-[#6B2142]">
          Guía de Tallas Personalizada · 1X a 5X
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold text-[#161514] leading-tight">
          Prendas que se adaptan a tu cuerpo real, nunca al revés
        </h1>
        <p className="text-base text-[#57534E] leading-relaxed">
          En moda de segunda mano cada marca talla distinto. Ingresa tus medidas una sola vez y calculamos automáticamente tu porcentaje de afinidad y holgura en cada prenda del catálogo.
        </p>
      </div>

      {/* Formulario + Diagnóstico de Talla */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white border border-[#E5E3DD] rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E3DD] pb-4">
            <div>
              <h2 className="font-editorial text-xl font-semibold text-[#161514]">
                Tus medidas personales
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Privadas y guardadas únicamente en tu cuenta
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F3F2EF] rounded-lg">
              {(['cm', 'in'] as MeasureUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnit(u)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    unit === u
                      ? 'bg-white text-[#161514] shadow-sm'
                      : 'text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  {u === 'cm' ? 'Centímetros' : 'Pulgadas'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514] flex justify-between">
                <span>Contorno de busto</span>
                <span className="text-[#57534E] font-mono tabular-nums">
                  {displayVal(bustCm)} {unit === 'cm' ? 'cm' : 'pulg'}
                </span>
              </span>
              <input
                type="range"
                min={unit === 'cm' ? 92 : 36}
                max={unit === 'cm' ? 168 : 66}
                step={unit === 'cm' ? 1 : 0.5}
                value={displayVal(bustCm)}
                onChange={(e) => handleMeasureChange(e.target.value, setBustCm, 80, 190)}
                className="w-full accent-[#6B2142]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514] flex justify-between">
                <span>Contorno de cintura</span>
                <span className="text-[#57534E] font-mono tabular-nums">
                  {displayVal(waistCm)} {unit === 'cm' ? 'cm' : 'pulg'}
                </span>
              </span>
              <input
                type="range"
                min={unit === 'cm' ? 76 : 30}
                max={unit === 'cm' ? 156 : 61}
                step={unit === 'cm' ? 1 : 0.5}
                value={displayVal(waistCm)}
                onChange={(e) => handleMeasureChange(e.target.value, setWaistCm, 65, 175)}
                className="w-full accent-[#6B2142]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514] flex justify-between">
                <span>Contorno de cadera</span>
                <span className="text-[#57534E] font-mono tabular-nums">
                  {displayVal(hipsCm)} {unit === 'cm' ? 'cm' : 'pulg'}
                </span>
              </span>
              <input
                type="range"
                min={unit === 'cm' ? 102 : 40}
                max={unit === 'cm' ? 178 : 70}
                step={unit === 'cm' ? 1 : 0.5}
                value={displayVal(hipsCm)}
                onChange={(e) => handleMeasureChange(e.target.value, setHipsCm, 90, 200)}
                className="w-full accent-[#6B2142]"
              />
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514] flex justify-between">
                <span>Estatura</span>
                <span className="text-[#57534E] font-mono tabular-nums">
                  {displayVal(heightCm)} {unit === 'cm' ? 'cm' : 'pulg'}
                </span>
              </span>
              <input
                type="range"
                min={unit === 'cm' ? 145 : 57}
                max={unit === 'cm' ? 190 : 75}
                step={unit === 'cm' ? 1 : 0.5}
                value={displayVal(heightCm)}
                onChange={(e) => handleMeasureChange(e.target.value, setHeightCm, 135, 210)}
                className="w-full accent-[#6B2142]"
              />
            </label>
          </div>

          {/* Preferencia de calce */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#161514] block">
              ¿Cómo prefieres que caigan tus prendas?
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-[#F3F2EF] rounded-xl">
              {(
                [
                  { id: 'tailored', label: 'Entallado' },
                  { id: 'balanced', label: 'Equilibrado' },
                  { id: 'relaxed', label: 'Relajado' },
                ] as { id: FitPreference; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFitPreference(opt.id);
                    setSavedBanner(false);
                  }}
                  className={`py-2 px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    fitPreference === opt.id
                      ? 'bg-white text-[#161514] shadow-sm'
                      : 'text-[#57534E] hover:text-[#161514]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514]">Talla habitual</span>
              <select
                value={usualSize}
                onChange={(e) => {
                  setUsualSize(e.target.value as PlusSize);
                  setSavedBanner(false);
                }}
                className="w-full px-3 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514]"
              >
                {PLUS_SIZES.map((s) => (
                  <option key={s} value={s}>
                    Talla {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-medium text-[#161514]">
                Objetivo de estilo (opcional)
              </span>
              <input
                type="text"
                maxLength={120}
                value={styleGoal}
                onChange={(e) => {
                  setStyleGoal(e.target.value);
                  setSavedBanner(false);
                }}
                placeholder="Ej. Comodidad en brazos y cintura definida"
                className="w-full px-3 py-2.5 text-sm bg-[#FAFAF8] border border-[#E5E3DD] rounded-lg text-[#161514] focus:outline-none focus:border-[#6B2142]"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E5E3DD]">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 text-sm font-semibold bg-[#6B2142] text-white rounded-xl hover:bg-[#541833] disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {saving ? 'Guardando medidas...' : 'Guardar mi perfil de talla'}
            </button>
            {savedBanner && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#166534]">
                <Check className="w-4 h-4" />
                {user
                  ? 'Guardado en tu cuenta'
                  : 'Guardado en este dispositivo'}
              </span>
            )}
          </div>
          {!user && (
            <p className="text-xs text-[#57534E]">
              ¿Quieres sincronizar tus medidas en todos tus dispositivos?{' '}
              <button
                type="button"
                onClick={onSignIn}
                className="text-[#6B2142] font-semibold underline underline-offset-4"
              >
                Inicia sesión con Google
              </button>
            </p>
          )}
        </form>

        {/* Tarjeta de resultado personalizado */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-[#E5E3DD] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs text-[#57534E]">
                  Tu talla recomendada en El Closet de Juli
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-editorial text-5xl font-semibold text-[#6B2142] tabular-nums">
                    {recommendation.primarySize}
                  </span>
                  <span className="text-sm text-[#57534E]">
                    Equivalente Colombia {recommendation.coRange}
                  </span>
                </div>
              </div>
              <Ruler className="w-6 h-6 text-[#6B2142]/70 shrink-0" />
            </div>

            <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#E5E3DD] text-xs">
              <div>
                <span className="text-[#57534E] block">Busto</span>
                <span className="text-base font-semibold text-[#161514] tabular-nums">
                  {recommendation.bustSize}
                </span>
              </div>
              <div>
                <span className="text-[#57534E] block">Cintura</span>
                <span className="text-base font-semibold text-[#161514] tabular-nums">
                  {recommendation.waistSize}
                </span>
              </div>
              <div>
                <span className="text-[#57534E] block">Cadera</span>
                <span className="text-base font-semibold text-[#161514] tabular-nums">
                  {recommendation.hipsSize}
                </span>
              </div>
            </div>

            <div className="space-y-3 text-sm text-[#57534E] leading-relaxed">
              <p className="text-[#161514] font-medium">
                {recommendation.proportionNote}
              </p>
              <p>{recommendation.stylingAdvice}</p>
            </div>
          </div>

          {/* Tabla de equivalencias Colombia */}
          <div className="bg-white border border-[#E5E3DD] rounded-2xl p-6 overflow-x-auto">
            <h3 className="font-editorial text-lg font-semibold text-[#161514] mb-4">
              Tabla de referencia Plus Size Colombia (cm)
            </h3>
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E5E3DD] text-[#57534E]">
                  <th className="py-2 font-medium">Talla</th>
                  <th className="py-2 font-medium">Equiv. CO</th>
                  <th className="py-2 font-medium">Busto</th>
                  <th className="py-2 font-medium">Cintura</th>
                  <th className="py-2 font-medium">Cadera</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E3DD]/60">
                {PLUS_SIZE_CHART.map((row) => {
                  const isMine = row.size === recommendation.primarySize;
                  return (
                    <tr
                      key={row.size}
                      className={isMine ? 'bg-[#FAF2F5] font-semibold text-[#6B2142]' : 'text-[#161514]'}
                    >
                      <td className="py-2.5">{row.size}</td>
                      <td className="py-2.5">{row.coRange}</td>
                      <td className="py-2.5 font-mono">
                        {row.bustRange[0]}–{row.bustRange[1]}
                      </td>
                      <td className="py-2.5 font-mono">
                        {row.waistRange[0]}–{row.waistRange[1]}
                      </td>
                      <td className="py-2.5 font-mono">
                        {row.hipsRange[0]}–{row.hipsRange[1]}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Mejores coincidencias en tienda */}
      <div className="space-y-6 pt-4 border-t border-[#E5E3DD]">
        <div>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#161514]">
            Prendas con mayor afinidad para tus medidas
          </h2>
          <p className="text-sm text-[#57534E] mt-1">
            Calculado en tiempo real comparando tus contornos con las medidas reales de cada prenda
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {topMatches.map(({ garment, fit }) => (
            <button
              key={garment.id}
              type="button"
              onClick={() => onSelectGarment(garment)}
              className="group text-left bg-white border border-[#E5E3DD] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B2142]"
            >
              <EditorialImage
                src={garment.imageUrl}
                alt={garment.title}
                title={garment.title}
                aspectClass="aspect-[3/4]"
              />
              <div className="p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6B2142] font-semibold tabular-nums">
                  <span>{fit?.score}% de afinidad</span>
                  <span>{fit?.verdict}</span>
                </div>
                <p className="text-xs text-[#57534E]">
                  {garment.brand} · Talla {garment.size} · {garment.condition}
                </p>
                <h3 className="font-sans text-base font-semibold text-[#161514] line-clamp-1">
                  {garment.title}
                </h3>
                <p className="text-sm font-semibold text-[#161514] tabular-nums">
                  {formatCOP(garment.price)} COP
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
