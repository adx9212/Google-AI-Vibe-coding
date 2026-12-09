import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CommunityPost,
  FitFeedback,
  FitProfile,
  GarmentCategory,
  GarmentCondition,
  GarmentItem,
  OrderRecord,
  PaymentMethod,
  PlusSize,
  PostCategory,
  PostComment,
  ReviewItem,
  StretchLevel,
  VALIDATION_LIMITS,
} from '../types';

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function formatTs(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function fetchUserFitProfile(uid: string): Promise<FitProfile | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      userId: data.userId,
      displayName: data.displayName,
      email: data.email,
      bustCm: Number(data.bustCm),
      waistCm: Number(data.waistCm),
      hipsCm: Number(data.hipsCm),
      heightCm: Number(data.heightCm),
      usualSize: data.usualSize,
      fitPreference: data.fitPreference,
      styleGoal: data.styleGoal || '',
      unit: data.unit || 'cm',
      updatedAt: formatTs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserFitProfile(profile: FitProfile): Promise<void> {
  const path = `users/${profile.userId}/private/profile`;
  try {
    await setDoc(doc(db, 'users', profile.userId, 'private', 'profile'), {
      userId: profile.userId,
      displayName: clampString(profile.displayName || 'Member', VALIDATION_LIMITS.maxDisplayName),
      email: clampString(profile.email || 'member@elclosetdejuli.com', 160),
      bustCm: Math.min(190, Math.max(80, Math.round(profile.bustCm))),
      waistCm: Math.min(175, Math.max(65, Math.round(profile.waistCm))),
      hipsCm: Math.min(200, Math.max(90, Math.round(profile.hipsCm))),
      heightCm: Math.min(210, Math.max(135, Math.round(profile.heightCm))),
      usualSize: profile.usualSize,
      fitPreference: profile.fitPreference,
      styleGoal: clampString(profile.styleGoal || '', VALIDATION_LIMITS.maxStyleGoal),
      unit: profile.unit,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAvailableListings(): Promise<GarmentItem[]> {
  const path = 'listings';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'available'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sellerId: data.sellerId,
          sellerName: data.sellerName,
          title: data.title,
          brand: data.brand,
          category: data.category,
          size: data.size,
          condition: data.condition,
          price: Number(data.price),
          originalPrice: Number(data.originalPrice),
          description: data.description,
          imageUrl: data.imageUrl,
          bustCm: Number(data.bustCm),
          waistCm: Number(data.waistCm),
          hipsCm: Number(data.hipsCm),
          stretch: data.stretch,
          fitNote: data.fitNote || '',
          status: data.status,
          buyerId: data.buyerId,
          createdAt: formatTs(data.createdAt),
        } as GarmentItem;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSellerListings(sellerId: string): Promise<GarmentItem[]> {
  const path = 'listings';
  try {
    const q = query(
      collection(db, path),
      where('sellerId', '==', sellerId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          sellerId: data.sellerId,
          sellerName: data.sellerName,
          title: data.title,
          brand: data.brand,
          category: data.category,
          size: data.size,
          condition: data.condition,
          price: Number(data.price),
          originalPrice: Number(data.originalPrice),
          description: data.description,
          imageUrl: data.imageUrl,
          bustCm: Number(data.bustCm),
          waistCm: Number(data.waistCm),
          hipsCm: Number(data.hipsCm),
          stretch: data.stretch,
          fitNote: data.fitNote || '',
          status: data.status,
          buyerId: data.buyerId,
          createdAt: formatTs(data.createdAt),
        } as GarmentItem;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateListingInput {
  sellerId: string;
  sellerName: string;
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
}

export async function createGarmentListing(input: CreateListingInput): Promise<GarmentItem> {
  const id = makeSafeId('item');
  const path = `listings/${id}`;
  const price = Math.min(
    VALIDATION_LIMITS.maxPriceCop,
    Math.max(VALIDATION_LIMITS.minPriceCop, Math.round(input.price))
  );
  const originalPrice = Math.min(
    VALIDATION_LIMITS.maxPriceCop * 2,
    Math.max(price, Math.round(input.originalPrice))
  );

  const payload = {
    sellerId: input.sellerId,
    sellerName: clampString(input.sellerName || 'Vendedora de la Comunidad', VALIDATION_LIMITS.maxDisplayName),
    title: clampString(input.title, VALIDATION_LIMITS.maxTitle),
    brand: clampString(input.brand, VALIDATION_LIMITS.maxBrand),
    category: input.category,
    size: input.size,
    condition: input.condition,
    price,
    originalPrice,
    description: clampString(input.description, VALIDATION_LIMITS.maxDescription),
    imageUrl: clampString(input.imageUrl, VALIDATION_LIMITS.maxImageUrl),
    bustCm: Math.min(200, Math.max(85, Math.round(input.bustCm))),
    waistCm: Math.min(185, Math.max(65, Math.round(input.waistCm))),
    hipsCm: Math.min(210, Math.max(90, Math.round(input.hipsCm))),
    stretch: input.stretch,
    fitNote: clampString(input.fitNote, VALIDATION_LIMITS.maxFitNote),
    status: 'available' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'listings', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteGarmentListing(listingId: string): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await deleteDoc(doc(db, 'listings', listingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface PlaceOrderInput {
  buyerId: string;
  buyerName: string;
  shippingAddress: string;
  shippingCity: string;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  items: GarmentItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
}

export async function placeOrder(input: PlaceOrderInput): Promise<OrderRecord> {
  const orderId = makeSafeId('ecj');
  const path = `orders/${orderId}`;
  const itemTitles = input.items
    .slice(0, 10)
    .map((item) => clampString(item.title, VALIDATION_LIMITS.maxTitle));

  const payload = {
    buyerId: input.buyerId,
    buyerName: clampString(input.buyerName, 100),
    shippingAddress: clampString(input.shippingAddress, VALIDATION_LIMITS.maxShippingAddress),
    shippingCity: clampString(input.shippingCity, VALIDATION_LIMITS.maxShippingCity),
    paymentMethod: input.paymentMethod,
    paymentSummary: clampString(input.paymentSummary, 80),
    itemsCount: input.items.length,
    subtotal: Math.round(input.subtotal * 100) / 100,
    shippingFee: Math.round(input.shippingFee * 100) / 100,
    total: Math.round(input.total * 100) / 100,
    status: 'confirmed' as const,
    itemTitles,
    createdAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', orderId), payload);

    for (const item of input.items) {
      if (!item.isCurated) {
        batch.update(doc(db, 'listings', item.id), {
          status: 'sold',
          buyerId: input.buyerId,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return {
      ...payload,
      id: orderId,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchBuyerOrders(buyerId: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('buyerId', '==', buyerId),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          buyerId: data.buyerId,
          buyerName: data.buyerName,
          shippingAddress: data.shippingAddress,
          shippingCity: data.shippingCity,
          paymentMethod: data.paymentMethod,
          paymentSummary: data.paymentSummary,
          itemsCount: Number(data.itemsCount),
          subtotal: Number(data.subtotal),
          shippingFee: Number(data.shippingFee),
          total: Number(data.total),
          status: data.status,
          itemTitles: Array.isArray(data.itemTitles) ? data.itemTitles : [],
          createdAt: formatTs(data.createdAt),
        } as OrderRecord;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCommunityPosts(): Promise<CommunityPost[]> {
  const path = 'community_posts';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId,
          authorName: data.authorName,
          authorSize: data.authorSize,
          type: data.type,
          title: data.title,
          body: data.body,
          stylingTip: data.stylingTip || '',
          imageUrl: data.imageUrl || '',
          visibility: 'public' as const,
          likesCount: Number(data.likesCount || 0),
          commentsCount: Number(data.commentsCount || 0),
          createdAt: formatTs(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreatePostInput {
  authorId: string;
  authorName: string;
  authorSize: PlusSize;
  type: PostCategory;
  title: string;
  body: string;
  stylingTip: string;
  imageUrl: string;
}

export async function createCommunityPost(input: CreatePostInput): Promise<CommunityPost> {
  const id = makeSafeId('post');
  const path = `community_posts/${id}`;
  const payload = {
    authorId: input.authorId,
    authorName: clampString(input.authorName || 'Member', VALIDATION_LIMITS.maxDisplayName),
    authorSize: input.authorSize,
    type: input.type,
    title: clampString(input.title, VALIDATION_LIMITS.maxPostTitle),
    body: clampString(input.body, VALIDATION_LIMITS.maxPostBody),
    stylingTip: clampString(input.stylingTip, VALIDATION_LIMITS.maxStylingTip),
    imageUrl: clampString(input.imageUrl, VALIDATION_LIMITS.maxImageUrl),
    visibility: 'public' as const,
    likesCount: 0,
    commentsCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'community_posts', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function togglePostLikeAtomic(
  postId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<boolean> {
  const path = `community_posts/${postId}/likes/${userId}`;
  try {
    const batch = writeBatch(db);
    const likeRef = doc(db, 'community_posts', postId, 'likes', userId);
    const postRef = doc(db, 'community_posts', postId);

    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(postRef, { likesCount: increment(-1) });
    } else {
      batch.set(likeRef, {
        userId,
        postId,
        createdAt: serverTimestamp(),
      });
      batch.update(postRef, { likesCount: increment(1) });
    }

    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPostComments(postId: string): Promise<PostComment[]> {
  const path = `community_posts/${postId}/comments`;
  try {
    const q = query(
      collection(db, 'community_posts', postId, 'comments'),
      where('postId', '==', postId),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId,
          authorName: data.authorName,
          postId: data.postId,
          text: data.text,
          createdAt: formatTs(data.createdAt),
        } as PostComment;
      })
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addPostCommentAtomic(
  postId: string,
  authorId: string,
  authorName: string,
  text: string
): Promise<PostComment> {
  const commentId = makeSafeId('cmt');
  const path = `community_posts/${postId}/comments/${commentId}`;
  const cleanedText = clampString(text, VALIDATION_LIMITS.maxComment);
  const cleanedAuthor = clampString(authorName || 'Member', VALIDATION_LIMITS.maxDisplayName);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'community_posts', postId, 'comments', commentId), {
      authorId,
      authorName: cleanedAuthor,
      postId,
      text: cleanedText,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'community_posts', postId), {
      commentsCount: increment(1),
    });
    await batch.commit();
    return {
      id: commentId,
      authorId,
      authorName: cleanedAuthor,
      postId,
      text: cleanedText,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchPublicReviews(): Promise<ReviewItem[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'public'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId,
          authorName: data.authorName,
          authorSize: data.authorSize,
          targetId: data.targetId,
          targetTitle: data.targetTitle,
          rating: Number(data.rating),
          fitFeedback: data.fitFeedback,
          comment: data.comment,
          visibility: 'public' as const,
          createdAt: formatTs(data.createdAt),
        };
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface CreateReviewInput {
  authorId: string;
  authorName: string;
  authorSize: PlusSize;
  targetId: string;
  targetTitle: string;
  rating: number;
  fitFeedback: FitFeedback;
  comment: string;
}

export async function createReview(input: CreateReviewInput): Promise<ReviewItem> {
  const id = makeSafeId('rev');
  const path = `reviews/${id}`;
  const payload = {
    authorId: input.authorId,
    authorName: clampString(input.authorName || 'Member', VALIDATION_LIMITS.maxDisplayName),
    authorSize: input.authorSize,
    targetId: input.targetId.replace(/[^a-zA-Z0-9_-]/g, ''),
    targetTitle: clampString(input.targetTitle, VALIDATION_LIMITS.maxTitle),
    rating: Math.min(5, Math.max(1, Math.round(input.rating))),
    fitFeedback: input.fitFeedback,
    comment: clampString(input.comment, VALIDATION_LIMITS.maxReviewComment),
    visibility: 'public' as const,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'reviews', id), payload);
    return {
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateListingStatus(
  listingId: string,
  status: 'available' | 'archived'
): Promise<void> {
  const path = `listings/${listingId}`;
  try {
    await updateDoc(doc(db, 'listings', listingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
