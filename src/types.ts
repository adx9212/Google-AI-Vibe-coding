export type PlusSize = '1X' | '2X' | '3X' | '4X' | '5X';

export type GarmentCategory =
  | 'Vestidos'
  | 'Blazers y Abrigos'
  | 'Denim'
  | 'Tejidos'
  | 'Conjuntos';

export type GarmentCondition =
  | 'Nuevo con Etiqueta'
  | 'Como Nuevo'
  | 'Con Amor Previo';

export type StretchLevel = 'none' | 'medium' | 'high';

export type FitPreference = 'tailored' | 'balanced' | 'relaxed';

export type MeasureUnit = 'cm' | 'in';

export type ListingStatus = 'available' | 'sold' | 'archived';

export type PostCategory = 'outfit' | 'styling_tip' | 'confidence';

export type FitFeedback = 'runs_small' | 'true_to_size' | 'runs_large';

export type PaymentMethod = 'card' | 'nequi' | 'pse' | 'cod';

export type ActiveTab = 'shop' | 'community' | 'sizing' | 'sell';

export const PLUS_SIZES: PlusSize[] = ['1X', '2X', '3X', '4X', '5X'];

export const GARMENT_CATEGORIES: GarmentCategory[] = [
  'Vestidos',
  'Blazers y Abrigos',
  'Denim',
  'Tejidos',
  'Conjuntos',
];

export const GARMENT_CONDITIONS: GarmentCondition[] = [
  'Nuevo con Etiqueta',
  'Como Nuevo',
  'Con Amor Previo',
];

export const COLOMBIAN_CITIES = [
  'Bogotá D.C.',
  'Medellín',
  'Cali',
  'Barranquilla',
  'Cartagena',
  'Bucaramanga',
  'Pereira',
  'Manizales',
  'Santa Marta',
  'Chía / Sabana',
] as const;

export const FREE_SHIPPING_THRESHOLD_COP = 250000;
export const STANDARD_SHIPPING_COP = 16000;

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  maxDisplayName: 80,
  maxTitle: 120,
  maxBrand: 60,
  maxDescription: 800,
  maxFitNote: 200,
  maxImageUrl: 500,
  maxPostTitle: 140,
  maxPostBody: 1200,
  maxStylingTip: 240,
  maxComment: 400,
  maxReviewComment: 600,
  maxStyleGoal: 120,
  maxShippingAddress: 240,
  maxShippingCity: 100,
  minPriceCop: 15000,
  maxPriceCop: 5000000,
} as const;

export function formatCOP(amount: number): string {
  return `$${Math.round(amount).toLocaleString('es-CO')}`;
}

export interface FitProfile {
  userId: string;
  displayName: string;
  email: string;
  bustCm: number;
  waistCm: number;
  hipsCm: number;
  heightCm: number;
  usualSize: PlusSize;
  fitPreference: FitPreference;
  styleGoal: string;
  unit: MeasureUnit;
  updatedAt?: string;
}

export interface GarmentItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerCity?: string;
  sellerRating?: number;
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
  status: ListingStatus;
  buyerId?: string;
  createdAt?: string;
  isCurated?: boolean;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorCity?: string;
  authorSize: PlusSize;
  type: PostCategory;
  title: string;
  body: string;
  stylingTip: string;
  imageUrl: string;
  visibility: 'public';
  likesCount: number;
  commentsCount: number;
  createdAt?: string;
  isCurated?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  postId: string;
  text: string;
  createdAt?: string;
}

export interface ReviewItem {
  id: string;
  authorId: string;
  authorName: string;
  authorSize: PlusSize;
  targetId: string;
  targetTitle: string;
  rating: number;
  fitFeedback: FitFeedback;
  comment: string;
  visibility: 'public';
  createdAt?: string;
  isCurated?: boolean;
}

export interface OrderRecord {
  id: string;
  buyerId: string;
  buyerName: string;
  shippingAddress: string;
  shippingCity: string;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  itemsCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  status: 'confirmed' | 'shipped' | 'delivered';
  itemTitles: string[];
  createdAt?: string;
}

export interface FitDetail {
  area: 'Busto' | 'Cintura' | 'Cadera';
  easeCm: number;
  note: string;
}

export interface GarmentFitMatch {
  score: number;
  verdict: 'Calce Ideal' | 'Caída Relajada' | 'Calce Entallado' | 'Ajuste Ceñido';
  summary: string;
  details: FitDetail[];
}
