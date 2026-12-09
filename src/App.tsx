import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { AccountDrawer } from './components/AccountDrawer';
import { BagCheckoutDrawer } from './components/BagCheckoutDrawer';
import { CommunityFeed } from './components/CommunityFeed';
import { MarketplaceView } from './components/MarketplaceView';
import { Navbar } from './components/Navbar';
import { ProductDetailModal } from './components/ProductDetailModal';
import { SellStudio } from './components/SellStudio';
import { SizingStudio } from './components/SizingStudio';
import { CURATED_GARMENTS, CURATED_POSTS, CURATED_REVIEWS } from './data/catalog';
import { auth, db, googleProvider } from './firebase';
import {
  addPostCommentAtomic,
  createCommunityPost,
  createGarmentListing,
  createReview,
  deleteGarmentListing,
  fetchAvailableListings,
  fetchBuyerOrders,
  fetchCommunityPosts,
  fetchPostComments,
  fetchPublicReviews,
  fetchSellerListings,
  fetchUserFitProfile,
  placeOrder,
  saveUserFitProfile,
  togglePostLikeAtomic,
} from './services/firestoreService';
import {
  ActiveTab,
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
} from './types';

const GUEST_PROFILE_KEY = 'ecj_guest_fit_profile_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('shop');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [liveListings, setLiveListings] = useState<GarmentItem[]>([]);
  const [myListings, setMyListings] = useState<GarmentItem[]>([]);
  const [livePosts, setLivePosts] = useState<CommunityPost[]>([]);
  const [curatedPostsState, setCuratedPostsState] = useState<CommunityPost[]>(CURATED_POSTS);
  const [liveReviews, setLiveReviews] = useState<ReviewItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [fitProfile, setFitProfile] = useState<FitProfile | null>(() => {
    try {
      const raw = localStorage.getItem(GUEST_PROFILE_KEY);
      return raw ? (JSON.parse(raw) as FitProfile) : null;
    } catch {
      return null;
    }
  });

  const [likedPostIds, setLikedPostIds] = useState<Set<string>>(new Set());
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [bag, setBag] = useState<GarmentItem[]>([]);
  const [selectedGarment, setSelectedGarment] = useState<GarmentItem | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3200);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public catalog, community feed, and reviews
  const loadPublicData = useCallback(async () => {
    setLoadingPublic(true);
    try {
      const [fetchedListings, fetchedPosts, fetchedReviews] = await Promise.all([
        fetchAvailableListings().catch(() => [] as GarmentItem[]),
        fetchCommunityPosts().catch(() => [] as CommunityPost[]),
        fetchPublicReviews().catch(() => [] as ReviewItem[]),
      ]);
      setLiveListings(fetchedListings);
      setLivePosts(fetchedPosts);
      setLiveReviews(fetchedReviews);
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  // Load private user data when signed in
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setMyListings([]);
      setOrders([]);
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    async function loadPrivate() {
      try {
        const [profile, sellerItems, buyerOrders] = await Promise.all([
          fetchUserFitProfile(uid).catch(() => null),
          fetchSellerListings(uid).catch(() => [] as GarmentItem[]),
          fetchBuyerOrders(uid).catch(() => [] as OrderRecord[]),
        ]);

        if (cancelled) return;
        setMyListings(sellerItems);
        setOrders(buyerOrders);

        if (profile) {
          setFitProfile(profile);
        } else {
          // If the guest configured measurements before signing in, persist them to Firestore
          const savedGuest = localStorage.getItem(GUEST_PROFILE_KEY);
          if (savedGuest) {
            try {
              const parsed = JSON.parse(savedGuest) as FitProfile;
              const synced: FitProfile = {
                ...parsed,
                userId: uid,
                displayName: user?.displayName || 'Miembro',
                email: user?.email || 'miembro@elclosetdejuli.co',
              };
              await saveUserFitProfile(synced);
              if (!cancelled) setFitProfile(synced);
            } catch {
              // Ignore invalid local draft
            }
          }
        }
      } catch {
        // Handled by structured Firestore error logger
      }
    }

    void loadPrivate();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Check which live community posts the signed-in user already liked
  useEffect(() => {
    if (!user || livePosts.length === 0) return;
    let cancelled = false;
    const uid = user.uid;

    async function checkLikes() {
      const checks = await Promise.all(
        livePosts.slice(0, 15).map(async (p) => {
          try {
            const snap = await getDoc(doc(db, 'community_posts', p.id, 'likes', uid));
            return snap.exists() ? p.id : null;
          } catch {
            return null;
          }
        })
      );
      if (cancelled) return;
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        for (const id of checks) {
          if (id) next.add(id);
        }
        return next;
      });
    }

    void checkLikes();
    return () => {
      cancelled = true;
    };
  }, [user, livePosts]);

  const allGarments = useMemo(() => {
    const liveIds = new Set(liveListings.map((l) => l.id));
    return [
      ...liveListings,
      ...CURATED_GARMENTS.filter((c) => !liveIds.has(c.id)),
    ];
  }, [liveListings]);

  const allPosts = useMemo(
    () => [...livePosts, ...curatedPostsState],
    [livePosts, curatedPostsState]
  );

  const allReviews = useMemo(
    () => [...liveReviews, ...CURATED_REVIEWS],
    [liveReviews]
  );

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('¡Bienvenida a El Closet de Juli!');
    } catch {
      showToast('No se completó el inicio de sesión. Intenta nuevamente.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Has cerrado sesión correctamente.');
  };

  const handleSaveFitProfile = async (profile: FitProfile) => {
    localStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(profile));
    setFitProfile(profile);
    if (user) {
      await saveUserFitProfile({
        ...profile,
        userId: user.uid,
        displayName: user.displayName || profile.displayName,
        email: user.email || profile.email,
      });
    }
    showToast('Perfil de talla actualizado.');
  };

  const handleAddToBag = (garment: GarmentItem) => {
    setBag((prev) => {
      if (prev.some((i) => i.id === garment.id)) return prev;
      return [...prev, garment];
    });
    setSelectedGarment(null);
    setBagOpen(true);
    showToast('Prenda agregada a tu bolsa.');
  };

  const handleRemoveFromBag = (id: string) => {
    setBag((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePlaceOrder = async (payload: {
    buyerName: string;
    shippingAddress: string;
    shippingCity: string;
    paymentMethod: PaymentMethod;
    paymentSummary: string;
    subtotal: number;
    shippingFee: number;
    total: number;
  }) => {
    if (!user) throw new Error('Debes iniciar sesión para completar el pago.');
    const order = await placeOrder({
      buyerId: user.uid,
      buyerName: payload.buyerName,
      shippingAddress: payload.shippingAddress,
      shippingCity: payload.shippingCity,
      paymentMethod: payload.paymentMethod,
      paymentSummary: payload.paymentSummary,
      items: bag,
      subtotal: payload.subtotal,
      shippingFee: payload.shippingFee,
      total: payload.total,
    });
    const boughtIds = new Set(bag.map((b) => b.id));
    setLiveListings((prev) => prev.filter((l) => !boughtIds.has(l.id)));
    setOrders((prev) => [order, ...prev]);
    setBag([]);
    showToast('¡Pedido confirmado con éxito!');
    return order;
  };

  const handleCreateListing = async (data: {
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
  }) => {
    if (!user) return;
    const created = await createGarmentListing({
      ...data,
      sellerId: user.uid,
      sellerName: user.displayName || 'Vendedora de la Comunidad',
    });
    setLiveListings((prev) => [created, ...prev]);
    setMyListings((prev) => [created, ...prev]);
    showToast('¡Tu prenda ya está en la tienda!');
  };

  const handleDeleteListing = async (id: string) => {
    await deleteGarmentListing(id);
    setLiveListings((prev) => prev.filter((l) => l.id !== id));
    setMyListings((prev) => prev.filter((l) => l.id !== id));
    showToast('Prenda retirada del catálogo.');
  };

  const handleCreatePost = async (data: {
    authorSize: PlusSize;
    type: PostCategory;
    title: string;
    body: string;
    stylingTip: string;
    imageUrl: string;
  }) => {
    if (!user) return;
    const created = await createCommunityPost({
      ...data,
      authorId: user.uid,
      authorName: user.displayName || 'Comunidad Juli',
    });
    setLivePosts((prev) => [created, ...prev]);
    showToast('¡Historia publicada en la comunidad!');
  };

  const handleToggleLike = async (post: CommunityPost) => {
    const currentlyLiked = likedPostIds.has(post.id);

    if (post.isCurated) {
      setLikedPostIds((prev) => {
        const next = new Set(prev);
        if (currentlyLiked) next.delete(post.id);
        else next.add(post.id);
        return next;
      });
      setCuratedPostsState((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, likesCount: Math.max(0, p.likesCount + (currentlyLiked ? -1 : 1)) }
            : p
        )
      );
      return;
    }

    if (!user) {
      void handleSignIn();
      return;
    }

    const nextLiked = await togglePostLikeAtomic(post.id, user.uid, currentlyLiked);
    setLikedPostIds((prev) => {
      const next = new Set(prev);
      if (nextLiked) next.add(post.id);
      else next.delete(post.id);
      return next;
    });
    setLivePosts((prev) =>
      prev.map((p) =>
        p.id === post.id
          ? { ...p, likesCount: Math.max(0, p.likesCount + (nextLiked ? 1 : -1)) }
          : p
      )
    );
  };

  const handleLoadComments = async (postId: string) => {
    const comments = await fetchPostComments(postId);
    setCommentsByPost((prev) => ({ ...prev, [postId]: comments }));
  };

  const handleAddComment = async (post: CommunityPost, text: string) => {
    if (!user) return;

    if (post.isCurated) {
      const localComment: PostComment = {
        id: `local-${Date.now()}`,
        authorId: user.uid,
        authorName: user.displayName || 'Miembro',
        postId: post.id,
        text,
        createdAt: new Date().toISOString(),
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [post.id]: [...(prev[post.id] || []), localComment],
      }));
      setCuratedPostsState((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p
        )
      );
      return;
    }

    const created = await addPostCommentAtomic(
      post.id,
      user.uid,
      user.displayName || 'Miembro',
      text
    );
    setCommentsByPost((prev) => ({
      ...prev,
      [post.id]: [...(prev[post.id] || []), created],
    }));
    setLivePosts((prev) =>
      prev.map((p) =>
        p.id === post.id ? { ...p, commentsCount: p.commentsCount + 1 } : p
      )
    );
  };

  const handleSubmitReview = async (data: {
    targetId: string;
    targetTitle: string;
    rating: number;
    fitFeedback: FitFeedback;
    authorSize: PlusSize;
    comment: string;
  }) => {
    if (!user) return;
    const created = await createReview({
      ...data,
      authorId: user.uid,
      authorName: user.displayName || 'Compradora Verificada',
    });
    setLiveReviews((prev) => [created, ...prev]);
    showToast('Reseña publicada. ¡Gracias por compartir!');
  };

  const navigateTo = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#161514]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={navigateTo}
        bagCount={bag.length}
        onOpenBag={() => setBagOpen(true)}
        user={user}
        onSignIn={handleSignIn}
        onOpenAccount={() => setAccountOpen(true)}
      />

      <main className="flex-1">
        {activeTab === 'shop' && (
          <MarketplaceView
            garments={allGarments}
            fitProfile={fitProfile}
            reviews={allReviews}
            loading={loadingPublic}
            onSelectGarment={setSelectedGarment}
            onGoToSizing={() => navigateTo('sizing')}
            onGoToSell={() => navigateTo('sell')}
            onGoToCommunity={() => navigateTo('community')}
          />
        )}

        {activeTab === 'sizing' && (
          <SizingStudio
            fitProfile={fitProfile}
            garments={allGarments}
            user={user}
            onSaveProfile={handleSaveFitProfile}
            onSelectGarment={setSelectedGarment}
            onSignIn={handleSignIn}
          />
        )}

        {activeTab === 'sell' && (
          <SellStudio
            user={user}
            myListings={myListings}
            onSignIn={handleSignIn}
            onCreateListing={handleCreateListing}
            onDeleteListing={handleDeleteListing}
          />
        )}

        {activeTab === 'community' && (
          <CommunityFeed
            posts={allPosts}
            likedPostIds={likedPostIds}
            commentsByPost={commentsByPost}
            user={user}
            defaultSize={fitProfile?.usualSize || '2X'}
            onSignIn={handleSignIn}
            onCreatePost={handleCreatePost}
            onToggleLike={handleToggleLike}
            onLoadComments={handleLoadComments}
            onAddComment={handleAddComment}
          />
        )}
      </main>

      {/* Pie de página sobrio y editorial */}
      <footer className="border-t border-[#E5E3DD] bg-white">
        <div className="max-w-[1280px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="font-editorial italic text-lg font-semibold text-[#161514]">
              El Closet de Juli
            </p>
            <p>
              Moda plus size de segunda mano y comunidad de estilo en Colombia · © 2026
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-medium">
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="hover:text-[#161514] transition-colors"
            >
              Tienda
            </button>
            <button
              type="button"
              onClick={() => navigateTo('community')}
              className="hover:text-[#161514] transition-colors"
            >
              Comunidad
            </button>
            <button
              type="button"
              onClick={() => navigateTo('sizing')}
              className="hover:text-[#161514] transition-colors"
            >
              Guía de Tallas
            </button>
            <button
              type="button"
              onClick={() => navigateTo('sell')}
              className="hover:text-[#161514] transition-colors"
            >
              Vender Prendas
            </button>
          </div>
        </div>
      </footer>

      {/* Modal de detalle de prenda */}
      {selectedGarment && (
        <ProductDetailModal
          garment={selectedGarment}
          fitProfile={fitProfile}
          reviews={allReviews}
          inBag={bag.some((i) => i.id === selectedGarment.id)}
          user={user}
          onClose={() => setSelectedGarment(null)}
          onAddToBag={handleAddToBag}
          onGoToSizing={() => navigateTo('sizing')}
          onSignIn={handleSignIn}
          onSubmitReview={handleSubmitReview}
        />
      )}

      {/* Panel lateral de Bolsa y Pago Seguro */}
      <BagCheckoutDrawer
        open={bagOpen}
        items={bag}
        user={user}
        onClose={() => setBagOpen(false)}
        onRemoveItem={handleRemoveFromBag}
        onSignIn={handleSignIn}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* Panel lateral de Mi Cuenta */}
      <AccountDrawer
        open={accountOpen}
        user={user}
        fitProfile={fitProfile}
        orders={orders}
        myListingsCount={myListings.length}
        onClose={() => setAccountOpen(false)}
        onGoToSizing={() => navigateTo('sizing')}
        onGoToSell={() => navigateTo('sell')}
        onSignOut={handleSignOut}
      />

      {/* Notificación discreta */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 bg-[#161514] text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
