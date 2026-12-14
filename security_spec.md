# Security Specification — Sinar Niaga POS & Stok

## 1. Data Invariants
1. Every store root document `/stores/{ownerUid}` belongs strictly to `request.auth.uid == ownerUid` with `email_verified == true`.
2. Every subcollection document (`products`, `suppliers`, `restocks`, `sales`) requires an authenticated verified owner (`request.auth.uid == ownerUid`) and `exists(/databases/$(database)/documents/stores/$(ownerUid))` (or atomic batch creation for `seeded` initialization).
3. All `ownerUid` fields in payloads must match `request.auth.uid` and remain immutable on update.
4. All `createdAt` timestamps must equal `request.time` and remain immutable; all `updatedAt` timestamps must equal `request.time`.
5. String fields and array fields (`items` in `sales`) enforce strict upper bounds (`maxLength` and `size() <= 100`) to prevent resource exhaustion.
6. Document IDs are validated via `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`).

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read/write to `/stores/uid123`.
2. Unverified email user (`email_verified: false`) attempting to create `/stores/uid123`.
3. Cross-tenant access: User B (`uidB`) attempting to read or write `/stores/uidA/products/prd1`.
4. Identity spoofing: User A writing `ownerUid: "uidB"` inside `/stores/uidA/products/prd1`.
5. Shadow field injection: Adding `"isAdmin": true` or `"ghostField": 1` to product creation.
6. Partial update bypass: Updating `ownerUid` or `createdAt` on `/stores/uidA/products/prd1`.
7. Client timestamp spoofing: Submitting a past/future `createdAt` timestamp instead of `serverTimestamp()`.
8. Oversized string injection: Injecting a 10KB string into `Product.nama` (`> 150` chars).
9. Invalid ID poisoning: Creating `/stores/uidA/products/bad$id%20`.
10. Unbounded array injection: Submitting > 100 items or empty `items` array in `/stores/uidA/sales/sale1`.
11. Negative pricing/stock manipulation: Submitting `hargaJual: -500` or `stok: -10`.
12. Invalid category enum: Submitting `kategori: "Elektronik"` instead of `"Sembako"` or `"Bahan Bangunan"`.
