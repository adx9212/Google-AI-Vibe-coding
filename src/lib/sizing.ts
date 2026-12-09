import {
  FitDetail,
  FitProfile,
  GarmentFitMatch,
  GarmentItem,
  MeasureUnit,
  PlusSize,
} from '../types';

export interface SizeChartRow {
  size: PlusSize;
  coRange: string;
  bustRange: [number, number];
  waistRange: [number, number];
  hipsRange: [number, number];
}

export const PLUS_SIZE_CHART: SizeChartRow[] = [
  {
    size: '1X',
    coRange: '14–16 (XL)',
    bustRange: [106, 114],
    waistRange: [88, 97],
    hipsRange: [114, 122],
  },
  {
    size: '2X',
    coRange: '18–20 (2XL)',
    bustRange: [115, 124],
    waistRange: [98, 108],
    hipsRange: [123, 133],
  },
  {
    size: '3X',
    coRange: '22–24 (3XL)',
    bustRange: [125, 135],
    waistRange: [109, 119],
    hipsRange: [134, 144],
  },
  {
    size: '4X',
    coRange: '26–28 (4XL)',
    bustRange: [136, 146],
    waistRange: [120, 131],
    hipsRange: [145, 156],
  },
  {
    size: '5X',
    coRange: '30–32 (5XL)',
    bustRange: [147, 160],
    waistRange: [132, 146],
    hipsRange: [157, 170],
  },
];

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10;
}

export function inchesToCm(inches: number): number {
  return Math.round(inches * 2.54);
}

export function formatMeasurement(cm: number, unit: MeasureUnit): string {
  if (unit === 'in') {
    return `${cmToInches(cm)} pulg`;
  }
  return `${Math.round(cm)} cm`;
}

function findSizeForMeasure(
  value: number,
  key: 'bustRange' | 'waistRange' | 'hipsRange'
): PlusSize {
  for (const row of PLUS_SIZE_CHART) {
    if (value <= row[key][1]) {
      return row.size;
    }
  }
  return '5X';
}

export interface SizeRecommendationSummary {
  primarySize: PlusSize;
  coRange: string;
  bustSize: PlusSize;
  waistSize: PlusSize;
  hipsSize: PlusSize;
  proportionNote: string;
  stylingAdvice: string;
}

export function recommendBaseSize(profile: FitProfile): SizeRecommendationSummary {
  const bustSize = findSizeForMeasure(profile.bustCm, 'bustRange');
  const waistSize = findSizeForMeasure(profile.waistCm, 'waistRange');
  const hipsSize = findSizeForMeasure(profile.hipsCm, 'hipsRange');

  const sizeIndex = (s: PlusSize) => PLUS_SIZE_CHART.findIndex((r) => r.size === s);
  const bIdx = sizeIndex(bustSize);
  const wIdx = sizeIndex(waistSize);
  const hIdx = sizeIndex(hipsSize);

  const maxIdx = Math.max(bIdx, wIdx, hIdx);
  const minIdx = Math.min(bIdx, wIdx, hIdx);

  let chosenIdx = Math.round((bIdx + wIdx + hIdx) / 3);
  if (profile.fitPreference === 'relaxed') {
    chosenIdx = maxIdx;
  } else if (maxIdx - minIdx >= 2) {
    chosenIdx = Math.min(4, Math.ceil((bIdx + wIdx + hIdx) / 3));
  }

  const row = PLUS_SIZE_CHART[chosenIdx] ?? PLUS_SIZE_CHART[1];

  let proportionNote = `Tu busto, cintura y cadera coinciden con la talla ${row.size} (${row.coRange}).`;
  if (hIdx > wIdx && hIdx >= bIdx) {
    proportionNote = `Tu cadera está en talla ${hipsSize} mientras tu cintura está en ${waistSize}. En pantalones o faldas rígidas prioriza ${hipsSize}, o busca vestidos envolventes y corte pierna ancha.`;
  } else if (bIdx > hIdx && bIdx >= wIdx) {
    proportionNote = `Tu busto se ubica en ${bustSize} y tu cadera en ${hipsSize}. Te favorecerán blazers abiertos, escotes en V envolventes y tejidos con elasticidad media.`;
  } else if (wIdx > hIdx) {
    proportionNote = `Tu cintura se ubica en ${waistSize}. El denim de tiro alto con elastano, los cortes imperio y el lino con caída suave te darán libertad total.`;
  }

  const stylingAdvice =
    profile.fitPreference === 'tailored'
      ? 'Prefieres una silueta definida y estructurada: busca prendas con +2 a +5 cm de holgura y hombros limpios.'
      : profile.fitPreference === 'relaxed'
        ? 'Disfrutas el movimiento fresco y suelto: prioriza prendas con +7 a +14 cm de holgura en fibras naturales.'
        : 'Prefieres un calce equilibrado para todos los días: apunta a +4 a +9 cm de holgura en busto y cadera con caída fluida.';

  return {
    primarySize: row.size,
    coRange: row.coRange,
    bustSize,
    waistSize,
    hipsSize,
    proportionNote,
    stylingAdvice,
  };
}

export function computeGarmentFit(
  profile: FitProfile | null,
  garment: GarmentItem
): GarmentFitMatch | null {
  if (!profile) return null;

  const stretchAllowance =
    garment.stretch === 'high' ? 8 : garment.stretch === 'medium' ? 4 : 0;

  const targetEase =
    profile.fitPreference === 'tailored'
      ? 4
      : profile.fitPreference === 'relaxed'
        ? 10
        : 6;

  const bustEase = garment.bustCm - profile.bustCm;
  const waistEase = garment.waistCm - profile.waistCm;
  const hipsEase = garment.hipsCm - profile.hipsCm;

  const scoreDimension = (ease: number, weight: number) => {
    const effectiveEase = ease + stretchAllowance;
    if (effectiveEase < -3) return Math.max(20, 62 + effectiveEase * 4) * weight;
    const diff = Math.abs(ease - targetEase);
    const raw = Math.max(58, 100 - diff * 2.4 + (garment.stretch === 'high' ? 4 : 0));
    return Math.min(99, raw) * weight;
  };

  const weights =
    garment.category === 'Denim'
      ? { b: 0.15, w: 0.4, h: 0.45 }
      : garment.category === 'Blazers y Abrigos' || garment.category === 'Tejidos'
        ? { b: 0.45, w: 0.3, h: 0.25 }
        : { b: 0.35, w: 0.3, h: 0.35 };

  const totalScore = Math.round(
    scoreDimension(bustEase, weights.b) +
      scoreDimension(waistEase, weights.w) +
      scoreDimension(hipsEase, weights.h)
  );

  const describeEase = (ease: number): string => {
    const eff = ease + stretchAllowance;
    if (eff < 0) return 'Puede quedar ajustado';
    if (ease < 3) return garment.stretch === 'none' ? 'Ajuste entallado' : 'Ajuste suave con elasticidad';
    if (ease <= 9) return 'Holgura cómoda y equilibrada';
    return 'Caída relajada y fluida';
  };

  const details: FitDetail[] = [
    { area: 'Busto', easeCm: bustEase, note: describeEase(bustEase) },
    { area: 'Cintura', easeCm: waistEase, note: describeEase(waistEase) },
    { area: 'Cadera', easeCm: hipsEase, note: describeEase(hipsEase) },
  ];

  const avgEase = (bustEase + waistEase + hipsEase) / 3;
  let verdict: GarmentFitMatch['verdict'] = 'Calce Ideal';
  if (totalScore >= 86) {
    verdict = avgEase > 10 ? 'Caída Relajada' : 'Calce Ideal';
  } else if (totalScore >= 74) {
    verdict = avgEase < 3 ? 'Calce Entallado' : 'Caída Relajada';
  } else {
    verdict = 'Ajuste Ceñido';
  }

  const sign = (n: number) => (n >= 0 ? `+${Math.round(n)}` : `${Math.round(n)}`);
  const prefLabel =
    profile.fitPreference === 'tailored'
      ? 'entallado'
      : profile.fitPreference === 'relaxed'
        ? 'relajado'
        : 'equilibrado';
  const stretchLabel =
    garment.stretch === 'none'
      ? 'tela estructurada sin elasticidad'
      : garment.stretch === 'medium'
        ? 'elasticidad media muy cómoda'
        : 'alta elasticidad adaptable';

  const summary =
    totalScore >= 86
      ? `Ideal para tu preferencia de calce ${prefLabel} (${sign(bustEase)} cm en busto, ${sign(hipsEase)} cm en cadera).`
      : totalScore >= 74
        ? `${avgEase > targetEase ? 'Ligeramente más holgada' : 'Ligeramente más ceñida'} que tu corte habitual — ${stretchLabel}.`
        : `Las medidas se alejan de tu rango ideal; revisa el busto (${garment.bustCm} cm) y cadera (${garment.hipsCm} cm) antes de comprar.`;

  return {
    score: Math.min(99, Math.max(45, totalScore)),
    verdict,
    summary,
    details,
  };
}
