import { useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Product,
  RestockRecord,
  SaleTransaction,
  StoreSettings,
  StoreState,
  Supplier,
  UserAccount,
} from '../types/store';
import { createSeedState } from '../data/seedData';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';

const STORAGE_KEY = 'toko_rz_store_v2';

function loadInitialState(): StoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreState;
      if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch (err) {
    console.error('Failed to parse local store state:', err);
  }
  return createSeedState();
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

export function useStoreData() {
  const [localState, setLocalState] = useState<StoreState>(loadInitialState);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [cloudSettings, setCloudSettings] = useState<StoreSettings | null>(null);
  const [cloudProducts, setCloudProducts] = useState<Product[]>([]);
  const [cloudSuppliers, setCloudSuppliers] = useState<Supplier[]>([]);
  const [cloudRestocks, setCloudRestocks] = useState<RestockRecord[]>([]);
  const [cloudSales, setCloudSales] = useState<SaleTransaction[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);

  // Persist local mode state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch (err) {
      console.error('Failed to save store state:', err);
    }
  }, [localState]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Ensure initial store profile & starter catalog exist once on first Google sign-in
  const ensureStoreInitialized = useCallback(async (user: User) => {
    const uid = user.uid;
    const storeRef = doc(db, 'stores', uid);
    try {
      const snap = await getDoc(storeRef);
      if (!snap.exists()) {
        const seed = createSeedState();
        const batch = writeBatch(db);
        const storeName = 'Toko RZ';

        batch.set(storeRef, {
          ownerUid: uid,
          ownerEmail: clampStr(user.email ?? '', 200),
          namaToko: clampStr(storeName, 120),
          alamat: clampStr(seed.settings.alamat, 300),
          telepon: clampStr(seed.settings.telepon, 40),
          catatanStruk: clampStr(seed.settings.catatanStruk, 240),
          seeded: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Seed 6 key products + 2 suppliers + 2 recent transactions (= 10 docs total, quota-friendly)
        for (const p of seed.products.slice(0, 6)) {
          const pRef = doc(db, 'stores', uid, 'products', p.id);
          const payload: Record<string, unknown> = {
            ownerUid: uid,
            kode: clampStr(p.kode, 40),
            nama: clampStr(p.nama, 150),
            kategori: p.kategori,
            satuan: clampStr(p.satuan, 30),
            stok: p.stok,
            minStok: p.minStok,
            hargaModal: p.hargaModal,
            hargaJual: p.hargaJual,
            hargaPasaran: p.hargaPasaran,
            isFastMoving: Boolean(p.isFastMoving),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (p.bundleSuggestion) {
            payload.bundleSuggestion = clampStr(p.bundleSuggestion, 240);
          }
          batch.set(pRef, payload);
        }

        for (const s of seed.suppliers.slice(0, 2)) {
          const sRef = doc(db, 'stores', uid, 'suppliers', s.id);
          batch.set(sRef, {
            ownerUid: uid,
            kode: clampStr(s.kode, 40),
            nama: clampStr(s.nama, 150),
            alamat: clampStr(s.alamat, 300),
            telepon: clampStr(s.telepon, 40),
            kategoriUtama: s.kategoriUtama,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        for (const trx of seed.sales.slice(0, 2)) {
          const tRef = doc(db, 'stores', uid, 'sales', trx.id);
          batch.set(tRef, {
            ownerUid: uid,
            nomorNota: clampStr(trx.nomorNota, 60),
            tanggal: clampStr(trx.tanggal, 60),
            namaPembeli: clampStr(trx.namaPembeli, 120),
            kasir: clampStr(user.displayName || trx.kasir, 120),
            items: trx.items.slice(0, 100),
            totalHarga: trx.totalHarga,
            totalModal: trx.totalModal,
            totalKeuntungan: trx.totalKeuntungan,
            uangBayar: trx.uangBayar,
            kembalian: trx.kembalian,
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stores/${uid}`);
    }
  }, []);

  // Subscribe to Firestore collections when authenticated via Google
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!authReady || !uid) {
      setCloudSettings(null);
      setCloudProducts([]);
      setCloudSuppliers([]);
      setCloudRestocks([]);
      setCloudSales([]);
      setCloudLoading(false);
      return;
    }

    let isMounted = true;
    setCloudLoading(true);

    ensureStoreInitialized(firebaseUser)
      .then(() => {
        if (isMounted) setCloudLoading(false);
      })
      .catch(() => {
        if (isMounted) setCloudLoading(false);
      });

    const storePath = `stores/${uid}`;
    const unsubStore = onSnapshot(
      doc(db, 'stores', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setCloudSettings({
            namaToko: d.namaToko ?? 'Toko Sinar Niaga',
            alamat: d.alamat ?? '-',
            telepon: d.telepon ?? '-',
            catatanStruk: d.catatanStruk ?? 'Terima kasih telah berbelanja.',
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, storePath)
    );

    const productsPath = `stores/${uid}/products`;
    const unsubProducts = onSnapshot(
      query(
        collection(db, 'stores', uid, 'products'),
        where('ownerUid', '==', uid),
        limit(150)
      ),
      (snap) => {
        const list: Product[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            kode: data.kode,
            nama: data.nama,
            kategori: data.kategori,
            satuan: data.satuan,
            stok: Number(data.stok ?? 0),
            minStok: Number(data.minStok ?? 0),
            hargaModal: Number(data.hargaModal ?? 0),
            hargaJual: Number(data.hargaJual ?? 0),
            hargaPasaran: Number(data.hargaPasaran ?? 0),
            bundleSuggestion: data.bundleSuggestion,
            isFastMoving: Boolean(data.isFastMoving),
            updatedAt: data.updatedAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
          };
        });
        setCloudProducts(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, productsPath)
    );

    const suppliersPath = `stores/${uid}/suppliers`;
    const unsubSuppliers = onSnapshot(
      query(
        collection(db, 'stores', uid, 'suppliers'),
        where('ownerUid', '==', uid),
        limit(100)
      ),
      (snap) => {
        const list: Supplier[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            kode: data.kode,
            nama: data.nama,
            alamat: data.alamat,
            telepon: data.telepon,
            kategoriUtama: data.kategoriUtama,
          };
        });
        setCloudSuppliers(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, suppliersPath)
    );

    const restocksPath = `stores/${uid}/restocks`;
    const unsubRestocks = onSnapshot(
      query(
        collection(db, 'stores', uid, 'restocks'),
        where('ownerUid', '==', uid),
        limit(100)
      ),
      (snap) => {
        const list: RestockRecord[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              tanggal: data.tanggal,
              supplierId: data.supplierId,
              supplierNama: data.supplierNama,
              productId: data.productId,
              productKode: data.productKode,
              productNama: data.productNama,
              satuan: data.satuan,
              jumlah: Number(data.jumlah ?? 0),
              hargaBeliSatuan: Number(data.hargaBeliSatuan ?? 0),
              totalBiaya: Number(data.totalBiaya ?? 0),
              catatan: data.catatan ?? '',
            };
          })
          .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
        setCloudRestocks(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, restocksPath)
    );

    const salesPath = `stores/${uid}/sales`;
    const unsubSales = onSnapshot(
      query(
        collection(db, 'stores', uid, 'sales'),
        where('ownerUid', '==', uid),
        limit(100)
      ),
      (snap) => {
        const list: SaleTransaction[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              nomorNota: data.nomorNota,
              tanggal: data.tanggal,
              namaPembeli: data.namaPembeli,
              kasir: data.kasir,
              items: data.items ?? [],
              totalHarga: Number(data.totalHarga ?? 0),
              totalModal: Number(data.totalModal ?? 0),
              totalKeuntungan: Number(data.totalKeuntungan ?? 0),
              uangBayar: Number(data.uangBayar ?? 0),
              kembalian: Number(data.kembalian ?? 0),
            };
          })
          .sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());
        setCloudSales(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, salesPath)
    );

    return () => {
      isMounted = false;
      unsubStore();
      unsubProducts();
      unsubSuppliers();
      unsubRestocks();
      unsubSales();
    };
  }, [authReady, firebaseUser, ensureStoreInitialized]);

  const isCloudMode = Boolean(firebaseUser);

  const activeUser: UserAccount | null = firebaseUser
    ? {
        id: firebaseUser.uid,
        nama: firebaseUser.displayName || 'Pemilik Toko',
        username: firebaseUser.email?.split('@')[0] || 'pemilik',
        password: '',
        peran: 'Pemilik',
        email: firebaseUser.email ?? undefined,
        photoURL: firebaseUser.photoURL ?? undefined,
        isGoogleAccount: true,
      }
    : localState.users.find((u) => u.id === localState.activeUserId) ?? null;

  const state: StoreState = isCloudMode
    ? {
        products: cloudProducts,
        suppliers: cloudSuppliers,
        restocks: cloudRestocks,
        sales: cloudSales,
        settings: cloudSettings ?? localState.settings,
        users: activeUser ? [activeUser, ...localState.users] : localState.users,
        activeUserId: activeUser?.id ?? null,
      }
    : localState;

  const loginWithGoogle = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('popup-closed-by-user')
          ? 'Jendela login Google ditutup sebelum selesai.'
          : 'Gagal masuk dengan akun Google. Pastikan pop-up browser diizinkan.';
      setAuthError(msg);
      return { ok: false, error: msg };
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; error?: string } => {
      setAuthError(null);
      const q = identifier.trim().toLowerCase();
      const found = localState.users.find(
        (u) =>
          (u.username.trim().toLowerCase() === q ||
            (u.contact ?? '').trim().toLowerCase() === q) &&
          u.password === password
      );
      if (!found) {
        return {
          ok: false,
          error: 'Username / Email / No. HP atau kata sandi tidak cocok.',
        };
      }
      setLocalState((prev) => ({ ...prev, activeUserId: found.id }));
      return { ok: true };
    },
    [localState.users]
  );

  const registerAccount = useCallback(
    (payload: {
      contact: string;
      username: string;
      password: string;
      nama?: string;
    }): { ok: boolean; error?: string } => {
      setAuthError(null);
      const contact = payload.contact.trim();
      const username = payload.username.trim();
      const password = payload.password;

      if (!contact || !username || !password) {
        return {
          ok: false,
          error: 'Mohon lengkapi Email/No. HP, Username, dan Kata Sandi.',
        };
      }
      if (password.length < 4) {
        return {
          ok: false,
          error: 'Kata sandi minimal 4 karakter.',
        };
      }

      const duplicate = localState.users.find(
        (u) =>
          u.username.trim().toLowerCase() === username.toLowerCase() ||
          (u.contact ?? '').trim().toLowerCase() === contact.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error:
            'Username atau Email/No. HP tersebut sudah terdaftar. Silakan masuk di tab Masuk.',
        };
      }

      const newUser: UserAccount = {
        id: `usr-${Date.now()}`,
        nama: payload.nama?.trim() || username,
        username,
        password,
        contact,
        email: contact.includes('@') ? contact : undefined,
        peran: 'Pemilik',
      };

      setLocalState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
        activeUserId: newUser.id,
      }));
      return { ok: true };
    },
    [localState.users]
  );

  const quickLogin = useCallback((userId: string) => {
    setAuthError(null);
    setLocalState((prev) => ({ ...prev, activeUserId: userId }));
  }, []);

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setLocalState((prev) => ({ ...prev, activeUserId: null }));
  }, [firebaseUser]);

  // Products CRUD
  const saveProduct = useCallback(
    async (product: Omit<Product, 'id' | 'updatedAt'> & { id?: string }) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const id = product.id ?? `prd-${Date.now()}`;
        const path = `stores/${uid}/products/${id}`;
        try {
          if (product.id) {
            const payload: Record<string, unknown> = {
              kode: clampStr(product.kode, 40),
              nama: clampStr(product.nama, 150),
              kategori: product.kategori,
              satuan: clampStr(product.satuan, 30),
              stok: Math.max(0, product.stok),
              minStok: Math.max(0, product.minStok),
              hargaModal: Math.max(0, product.hargaModal),
              hargaJual: Math.max(1, product.hargaJual),
              hargaPasaran: Math.max(0, product.hargaPasaran),
              isFastMoving: Boolean(product.isFastMoving),
              updatedAt: serverTimestamp(),
            };
            if (product.bundleSuggestion) {
              payload.bundleSuggestion = clampStr(product.bundleSuggestion, 240);
            }
            await updateDoc(doc(db, 'stores', uid, 'products', id), payload);
          } else {
            const payload: Record<string, unknown> = {
              ownerUid: uid,
              kode: clampStr(product.kode, 40),
              nama: clampStr(product.nama, 150),
              kategori: product.kategori,
              satuan: clampStr(product.satuan, 30),
              stok: Math.max(0, product.stok),
              minStok: Math.max(0, product.minStok),
              hargaModal: Math.max(0, product.hargaModal),
              hargaJual: Math.max(1, product.hargaJual),
              hargaPasaran: Math.max(0, product.hargaPasaran),
              isFastMoving: Boolean(product.isFastMoving),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            if (product.bundleSuggestion) {
              payload.bundleSuggestion = clampStr(product.bundleSuggestion, 240);
            }
            await setDoc(doc(db, 'stores', uid, 'products', id), payload);
          }
        } catch (error) {
          handleFirestoreError(
            error,
            product.id ? OperationType.UPDATE : OperationType.CREATE,
            path
          );
        }
        return;
      }

      const now = new Date().toISOString();
      setLocalState((prev) => {
        if (product.id) {
          return {
            ...prev,
            products: prev.products.map((p) =>
              p.id === product.id ? { ...p, ...product, id: p.id, updatedAt: now } : p
            ),
          };
        }
        const newProduct: Product = {
          ...product,
          id: `prd-${Date.now()}`,
          updatedAt: now,
        };
        return { ...prev, products: [newProduct, ...prev.products] };
      });
    },
    [firebaseUser]
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}/products/${productId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'products', productId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
        return;
      }
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
    },
    [firebaseUser]
  );

  const updateProductPrice = useCallback(
    async (productId: string, newHargaJual: number) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}/products/${productId}`;
        try {
          await updateDoc(doc(db, 'stores', uid, 'products', productId), {
            hargaJual: Math.max(1, newHargaJual),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        return;
      }
      const now = new Date().toISOString();
      setLocalState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, hargaJual: newHargaJual, updatedAt: now } : p
        ),
      }));
    },
    [firebaseUser]
  );

  // Suppliers CRUD
  const saveSupplier = useCallback(
    async (supplier: Omit<Supplier, 'id'> & { id?: string }) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const id = supplier.id ?? `sup-${Date.now()}`;
        const path = `stores/${uid}/suppliers/${id}`;
        try {
          if (supplier.id) {
            await updateDoc(doc(db, 'stores', uid, 'suppliers', id), {
              kode: clampStr(supplier.kode, 40),
              nama: clampStr(supplier.nama, 150),
              alamat: clampStr(supplier.alamat, 300),
              telepon: clampStr(supplier.telepon, 40),
              kategoriUtama: supplier.kategoriUtama,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'stores', uid, 'suppliers', id), {
              ownerUid: uid,
              kode: clampStr(supplier.kode, 40),
              nama: clampStr(supplier.nama, 150),
              alamat: clampStr(supplier.alamat, 300),
              telepon: clampStr(supplier.telepon, 40),
              kategoriUtama: supplier.kategoriUtama,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (error) {
          handleFirestoreError(
            error,
            supplier.id ? OperationType.UPDATE : OperationType.CREATE,
            path
          );
        }
        return;
      }

      setLocalState((prev) => {
        if (supplier.id) {
          return {
            ...prev,
            suppliers: prev.suppliers.map((s) =>
              s.id === supplier.id ? { ...s, ...supplier, id: s.id } : s
            ),
          };
        }
        const newSupplier: Supplier = { ...supplier, id: `sup-${Date.now()}` };
        return { ...prev, suppliers: [newSupplier, ...prev.suppliers] };
      });
    },
    [firebaseUser]
  );

  const deleteSupplier = useCallback(
    async (supplierId: string) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}/suppliers/${supplierId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'suppliers', supplierId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
        return;
      }
      setLocalState((prev) => ({
        ...prev,
        suppliers: prev.suppliers.filter((s) => s.id !== supplierId),
      }));
    },
    [firebaseUser]
  );

  // Restock
  const recordRestock = useCallback(
    async (payload: {
      supplierId: string;
      productId: string;
      jumlah: number;
      hargaBeliSatuan: number;
      catatan: string;
      updateModalPrice: boolean;
    }) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const supplier = cloudSuppliers.find((s) => s.id === payload.supplierId);
        const product = cloudProducts.find((p) => p.id === payload.productId);
        if (!supplier || !product || payload.jumlah <= 0) return;

        const rstId = `rst-${Date.now()}`;
        const path = `stores/${uid}/restocks/${rstId}`;
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'stores', uid, 'restocks', rstId), {
            ownerUid: uid,
            tanggal: new Date().toISOString(),
            supplierId: supplier.id,
            supplierNama: clampStr(supplier.nama, 150),
            productId: product.id,
            productKode: clampStr(product.kode, 40),
            productNama: clampStr(product.nama, 150),
            satuan: clampStr(product.satuan, 30),
            jumlah: payload.jumlah,
            hargaBeliSatuan: payload.hargaBeliSatuan,
            totalBiaya: payload.jumlah * payload.hargaBeliSatuan,
            catatan: clampStr(payload.catatan || 'Pengambilan stok supplier', 240),
            createdAt: serverTimestamp(),
          });

          batch.update(doc(db, 'stores', uid, 'products', product.id), {
            stok: product.stok + payload.jumlah,
            hargaModal: payload.updateModalPrice
              ? payload.hargaBeliSatuan
              : product.hargaModal,
            updatedAt: serverTimestamp(),
          });

          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
        return;
      }

      setLocalState((prev) => {
        const supplier = prev.suppliers.find((s) => s.id === payload.supplierId);
        const product = prev.products.find((p) => p.id === payload.productId);
        if (!supplier || !product || payload.jumlah <= 0) return prev;

        const now = new Date().toISOString();
        const newRestock: RestockRecord = {
          id: `rst-${Date.now()}`,
          tanggal: now,
          supplierId: supplier.id,
          supplierNama: supplier.nama,
          productId: product.id,
          productKode: product.kode,
          productNama: product.nama,
          satuan: product.satuan,
          jumlah: payload.jumlah,
          hargaBeliSatuan: payload.hargaBeliSatuan,
          totalBiaya: payload.jumlah * payload.hargaBeliSatuan,
          catatan: payload.catatan.trim() || 'Pengambilan stok supplier',
        };

        return {
          ...prev,
          restocks: [newRestock, ...prev.restocks],
          products: prev.products.map((p) =>
            p.id === product.id
              ? {
                  ...p,
                  stok: p.stok + payload.jumlah,
                  hargaModal: payload.updateModalPrice
                    ? payload.hargaBeliSatuan
                    : p.hargaModal,
                  updatedAt: now,
                }
              : p
          ),
        };
      });
    },
    [firebaseUser, cloudSuppliers, cloudProducts]
  );

  // Sales Transaction
  const createSaleTransaction = useCallback(
    (trx: Omit<SaleTransaction, 'id'>): SaleTransaction => {
      const id = `trx-${Date.now()}`;
      const fullTrx: SaleTransaction = { ...trx, id };

      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}/sales/${id}`;
        const batch = writeBatch(db);
        batch.set(doc(db, 'stores', uid, 'sales', id), {
          ownerUid: uid,
          nomorNota: clampStr(trx.nomorNota, 60),
          tanggal: clampStr(trx.tanggal, 60),
          namaPembeli: clampStr(trx.namaPembeli, 120),
          kasir: clampStr(trx.kasir, 120),
          items: trx.items.slice(0, 100),
          totalHarga: trx.totalHarga,
          totalModal: trx.totalModal,
          totalKeuntungan: trx.totalKeuntungan,
          uangBayar: trx.uangBayar,
          kembalian: trx.kembalian,
          createdAt: serverTimestamp(),
        });

        const qtyById: Record<string, number> = {};
        for (const item of trx.items) {
          qtyById[item.productId] = (qtyById[item.productId] ?? 0) + item.qty;
        }
        for (const [productId, qty] of Object.entries(qtyById)) {
          const prod = cloudProducts.find((p) => p.id === productId);
          if (prod) {
            batch.update(doc(db, 'stores', uid, 'products', productId), {
              stok: Math.max(0, prod.stok - qty),
              updatedAt: serverTimestamp(),
            });
          }
        }

        batch.commit().catch((error) => {
          handleFirestoreError(error, OperationType.WRITE, path);
        });
        return fullTrx;
      }

      setLocalState((prev) => {
        const qtyById: Record<string, number> = {};
        for (const item of trx.items) {
          qtyById[item.productId] = (qtyById[item.productId] ?? 0) + item.qty;
        }
        const now = new Date().toISOString();
        return {
          ...prev,
          sales: [fullTrx, ...prev.sales],
          products: prev.products.map((p) =>
            qtyById[p.id]
              ? { ...p, stok: Math.max(0, p.stok - qtyById[p.id]), updatedAt: now }
              : p
          ),
        };
      });
      return fullTrx;
    },
    [firebaseUser, cloudProducts]
  );

  const deleteSaleTransaction = useCallback(
    async (saleId: string) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}/sales/${saleId}`;
        try {
          await deleteDoc(doc(db, 'stores', uid, 'sales', saleId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
        return;
      }

      setLocalState((prev) => ({
        ...prev,
        sales: prev.sales.filter((s) => s.id !== saleId),
      }));
    },
    [firebaseUser]
  );

  const clearSalesHistory = useCallback(async () => {
    if (firebaseUser) {
      const uid = firebaseUser.uid;
      try {
        for (let i = 0; i < cloudSales.length; i += 400) {
          const batch = writeBatch(db);
          for (const s of cloudSales.slice(i, i + 400)) {
            batch.delete(doc(db, 'stores', uid, 'sales', s.id));
          }
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stores/${uid}/sales`);
      }
      return;
    }

    setLocalState((prev) => ({
      ...prev,
      sales: [],
    }));
  }, [firebaseUser, cloudSales]);

  // Settings & Users
  const updateSettings = useCallback(
    async (settings: StoreSettings) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `stores/${uid}`;
        try {
          await updateDoc(doc(db, 'stores', uid), {
            namaToko: clampStr(settings.namaToko, 120),
            alamat: clampStr(settings.alamat, 300),
            telepon: clampStr(settings.telepon, 40),
            catatanStruk: clampStr(settings.catatanStruk, 240),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        return;
      }
      setLocalState((prev) => ({ ...prev, settings }));
    },
    [firebaseUser]
  );

  const saveUser = useCallback((user: Omit<UserAccount, 'id'> & { id?: string }) => {
    setLocalState((prev) => {
      if (user.id) {
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id === user.id ? { ...u, ...user, id: u.id } : u
          ),
        };
      }
      const newUser: UserAccount = { ...user, id: `usr-${Date.now()}` };
      return { ...prev, users: [...prev.users, newUser] };
    });
  }, []);

  const deleteUser = useCallback((userId: string) => {
    setLocalState((prev) => {
      if (prev.users.length <= 1 || prev.activeUserId === userId) return prev;
      return {
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
      };
    });
  }, []);

  const clearAllStoreData = useCallback(async () => {
    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const refs = [
        ...cloudProducts.map((p) => doc(db, 'stores', uid, 'products', p.id)),
        ...cloudSuppliers.map((s) => doc(db, 'stores', uid, 'suppliers', s.id)),
        ...cloudRestocks.map((r) => doc(db, 'stores', uid, 'restocks', r.id)),
        ...cloudSales.map((t) => doc(db, 'stores', uid, 'sales', t.id)),
      ];
      try {
        for (let i = 0; i < refs.length; i += 400) {
          const batch = writeBatch(db);
          for (const ref of refs.slice(i, i + 400)) {
            batch.delete(ref);
          }
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stores/${uid}`);
      }
      return;
    }

    setLocalState((prev) => ({
      ...prev,
      products: [],
      suppliers: [],
      restocks: [],
      sales: [],
    }));
  }, [firebaseUser, cloudProducts, cloudSuppliers, cloudRestocks, cloudSales]);

  const resetToSeed = useCallback(async () => {
    if (firebaseUser) {
      const uid = firebaseUser.uid;
      const seed = createSeedState();
      const batch = writeBatch(db);

      batch.update(doc(db, 'stores', uid), {
        namaToko: clampStr(seed.settings.namaToko, 120),
        alamat: clampStr(seed.settings.alamat, 300),
        telepon: clampStr(seed.settings.telepon, 40),
        catatanStruk: clampStr(seed.settings.catatanStruk, 240),
        updatedAt: serverTimestamp(),
      });

      for (const p of seed.products.slice(0, 6)) {
        const payload: Record<string, unknown> = {
          ownerUid: uid,
          kode: clampStr(p.kode, 40),
          nama: clampStr(p.nama, 150),
          kategori: p.kategori,
          satuan: clampStr(p.satuan, 30),
          stok: p.stok,
          minStok: p.minStok,
          hargaModal: p.hargaModal,
          hargaJual: p.hargaJual,
          hargaPasaran: p.hargaPasaran,
          isFastMoving: Boolean(p.isFastMoving),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (p.bundleSuggestion) {
          payload.bundleSuggestion = clampStr(p.bundleSuggestion, 240);
        }
        batch.set(doc(db, 'stores', uid, 'products', p.id), payload);
      }

      for (const s of seed.suppliers.slice(0, 2)) {
        batch.set(doc(db, 'stores', uid, 'suppliers', s.id), {
          ownerUid: uid,
          kode: clampStr(s.kode, 40),
          nama: clampStr(s.nama, 150),
          alamat: clampStr(s.alamat, 300),
          telepon: clampStr(s.telepon, 40),
          kategoriUtama: s.kategoriUtama,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `stores/${uid}`);
      }
      return;
    }

    const fresh = createSeedState();
    setLocalState((prev) => ({
      ...fresh,
      activeUserId: prev.activeUserId ? fresh.users[0].id : null,
    }));
  }, [firebaseUser]);

  const importState = useCallback(
    async (newState: StoreState) => {
      if (firebaseUser) {
        const uid = firebaseUser.uid;
        const batch = writeBatch(db);
        if (newState.settings) {
          batch.update(doc(db, 'stores', uid), {
            namaToko: clampStr(newState.settings.namaToko || 'Toko RZ', 120),
            alamat: clampStr(newState.settings.alamat || '-', 300),
            telepon: clampStr(newState.settings.telepon || '-', 40),
            catatanStruk: clampStr(newState.settings.catatanStruk || 'Terima kasih.', 240),
            updatedAt: serverTimestamp(),
          });
        }
        for (const p of (newState.products ?? []).slice(0, 100)) {
          const safeId = (p.id || `prd-${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
          const payload: Record<string, unknown> = {
            ownerUid: uid,
            kode: clampStr(p.kode, 40),
            nama: clampStr(p.nama, 150),
            kategori: p.kategori === 'Bahan Bangunan' ? 'Bahan Bangunan' : 'Sembako',
            satuan: clampStr(p.satuan, 30),
            stok: Math.max(0, Number(p.stok) || 0),
            minStok: Math.max(0, Number(p.minStok) || 0),
            hargaModal: Math.max(0, Number(p.hargaModal) || 0),
            hargaJual: Math.max(1, Number(p.hargaJual) || 1),
            hargaPasaran: Math.max(0, Number(p.hargaPasaran) || 0),
            isFastMoving: Boolean(p.isFastMoving),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (p.bundleSuggestion) {
            payload.bundleSuggestion = clampStr(p.bundleSuggestion, 240);
          }
          batch.set(doc(db, 'stores', uid, 'products', safeId), payload);
        }
        for (const s of (newState.suppliers ?? []).slice(0, 50)) {
          const safeId = (s.id || `sup-${Date.now()}`).replace(/[^a-zA-Z0-9_\-]/g, '_');
          batch.set(doc(db, 'stores', uid, 'suppliers', safeId), {
            ownerUid: uid,
            kode: clampStr(s.kode, 40),
            nama: clampStr(s.nama, 150),
            alamat: clampStr(s.alamat, 300),
            telepon: clampStr(s.telepon, 40),
            kategoriUtama: s.kategoriUtama || 'Campuran',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        try {
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `stores/${uid}`);
        }
        return;
      }

      setLocalState((prev) => ({
        ...newState,
        activeUserId: prev.activeUserId ?? newState.users[0]?.id ?? null,
      }));
    },
    [firebaseUser]
  );

  return {
    state,
    activeUser,
    authReady,
    authLoading,
    authError,
    cloudLoading,
    isCloudMode,
    loginWithGoogle,
    login,
    registerAccount,
    quickLogin,
    logout,
    saveProduct,
    deleteProduct,
    updateProductPrice,
    saveSupplier,
    deleteSupplier,
    recordRestock,
    createSaleTransaction,
    deleteSaleTransaction,
    clearSalesHistory,
    updateSettings,
    saveUser,
    deleteUser,
    clearAllStoreData,
    resetToSeed,
    importState,
  };
}
