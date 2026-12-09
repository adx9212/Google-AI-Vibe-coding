/**
 * Payload-First Security TDD specification for El Closet de Juli Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial scenarios against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'PII Snooping on private fit profile',
    operation: 'get',
    path: '/users/userA/private/profile',
    auth: { uid: 'userB', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email creating listing',
    operation: 'create',
    path: '/listings/item-unverified',
    auth: { uid: 'userA', email_verified: false },
    payload: { sellerId: 'userA', status: 'available' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Identity spoofing sellerId',
    operation: 'create',
    path: '/listings/item-spoof',
    auth: { uid: 'userB', email_verified: true },
    payload: { sellerId: 'userA', status: 'available' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field injection on listing',
    operation: 'create',
    path: '/listings/item-shadow',
    auth: { uid: 'userA', email_verified: true },
    payload: { sellerId: 'userA', isFeatured: true, status: 'available' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Terminal state update on sold listing',
    operation: 'update',
    path: '/listings/item-sold',
    auth: { uid: 'userA', email_verified: true },
    payload: { status: 'available' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Buyer tampering with listing price during checkout',
    operation: 'update',
    path: '/listings/item-available',
    auth: { uid: 'buyerB', email_verified: true },
    payload: { status: 'sold', buyerId: 'buyerB', price: 15000 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Order scraping by non-owner',
    operation: 'list',
    path: '/orders',
    auth: { uid: 'userB', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Order array poisoning with oversized itemTitles',
    operation: 'create',
    path: '/orders/order-poison',
    auth: { uid: 'userA', email_verified: true },
    payload: {
      buyerId: 'userA',
      itemTitles: Array.from({ length: 15 }, (_, i) => `Prenda ${i}`),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Non-atomic likesCount inflation without like doc',
    operation: 'update',
    path: '/community_posts/post-1',
    auth: { uid: 'userA', email_verified: true },
    payload: { likesCount: 999 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Orphaned comment under non-existent post',
    operation: 'create',
    path: '/community_posts/does-not-exist/comments/cmt-1',
    auth: { uid: 'userA', email_verified: true },
    payload: { authorId: 'userA', postId: 'does-not-exist', text: 'Hola' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path ID poisoning with disallowed characters',
    operation: 'create',
    path: '/reviews/bad$id!payload',
    auth: { uid: 'userA', email_verified: true },
    payload: { authorId: 'userA', rating: 5 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client timestamp forgery on review creation',
    operation: 'create',
    path: '/reviews/rev-forged-time',
    auth: { uid: 'userA', email_verified: true },
    payload: { authorId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
