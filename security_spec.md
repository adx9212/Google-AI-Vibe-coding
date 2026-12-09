# Security Specification — El Closet de Juli

## 1. Data Invariants

1. **PII Isolation (Split Collection)**: Private user measurements and email stored under `/users/{userId}/private/profile` are strictly readable and writable ONLY by the verified owner (`request.auth.uid == userId`).
2. **Order Privacy & Immutability**: `/orders/{orderId}` contains Colombian shipping addresses and masked payment summaries. Only the owning `buyerId` may read or list their own orders; orders cannot be modified or deleted by clients after creation.
3. **Listing Ownership & Terminal Lock**: Any verified user may publish a garment with `sellerId == request.auth.uid` and `status == 'available'`. Once `status == 'sold'`, no further updates or deletes are permitted.
4. **Atomic Likes & Comments (Master Gate)**: Likes (`/community_posts/{postId}/likes/{likeId}`) and comments (`/community_posts/{postId}/comments/{commentId}`) verify that the parent public post exists and enforce atomic counter synchronization via `getAfter` / `existsAfter`.
5. **Temporal & Volumetric Integrity**: Every `createdAt` / `updatedAt` equals `request.time`. Every string and list is strictly bounded to prevent Denial-of-Wallet resource exhaustion.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **PII Snooping**: Authenticated User B attempts `get` on `/users/userA/private/profile`. -> MUST BE `PERMISSION_DENIED`.
2. **Unverified Write**: Authenticated user with `email_verified: false` attempts to create a listing. -> MUST BE `PERMISSION_DENIED`.
3. **Identity Spoofing on Listing**: User B creates `/listings/item-1` with `sellerId: "userA"`. -> MUST BE `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A creates a listing containing an undeclared ghost field `{ "isFeatured": true }`. -> MUST BE `PERMISSION_DENIED`.
5. **Terminal State Bypass**: Seller attempts to edit price or re-open a listing whose `status` is already `'sold'`. -> MUST BE `PERMISSION_DENIED`.
6. **Unauthorized Price Tampering**: Buyer attempts to lower `price` to `15000` during purchase update. -> MUST BE `PERMISSION_DENIED`.
7. **Order Scraping (Query Trust Test)**: User B attempts to list `/orders` without matching `buyerId == request.auth.uid`. -> MUST BE `PERMISSION_DENIED`.
8. **Unbounded Array Poisoning**: User A submits an order with 25 items in `itemTitles` or a non-string first element. -> MUST BE `PERMISSION_DENIED`.
9. **Non-Atomic Like Inflation**: User A increments `likesCount` on `/community_posts/post-1` without creating `/community_posts/post-1/likes/{uid}` in the same batch. -> MUST BE `PERMISSION_DENIED`.
10. **Orphaned Comment**: User A writes a comment under `/community_posts/nonexistent-post/comments/c1`. -> MUST BE `PERMISSION_DENIED`.
11. **Path ID Poisoning**: User A writes a document with a 200-character or invalid-symbol ID (`item$drop!`). -> MUST BE `PERMISSION_DENIED`.
12. **Client Timestamp Forgery**: User A creates a review with a backdated client timestamp instead of `serverTimestamp()`. -> MUST BE `PERMISSION_DENIED`.
