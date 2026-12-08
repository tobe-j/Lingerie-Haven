"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { removePurchasedCartItems, type PurchasedCartLine } from "@/lib/cart";
import { CART_STORAGE_KEY, CATEGORY_META, FULFILLED_ORDERS_STORAGE_KEY, STORAGE_KEY } from "@/lib/data";
import { placeholderFor } from "@/lib/placeholders";
import { buildWhatsAppOrderUrl, initiatePaystackPayment } from "@/lib/checkout";
import { mapProductRow, PRODUCT_SELECT, type ProductRow } from "@/lib/mapProducts";
import { firstAvailableColor, firstAvailableSize, firstAvailableVariant, stockFor } from "@/lib/stock";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { BulkProductDraft } from "@/lib/bulkProducts";
import type { CartItem, Product, SortCriteria } from "@/lib/types";

export type ModalName = "search" | "size" | "login" | "addProduct";
export type Backend = "supabase" | "local";

export interface NewProductInput {
  name: string;
  category: string;
  subcategory: string;
  price: number;
  /** Units in stock. In Supabase mode this is applied to each selected size. */
  stock: number;
  badge: string;
  brand: string;
  sizes: string[];
  colors: string[];
  imageDataUrl: string | null;
  imageFile: File | null;
}

export interface DeliveryDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

export interface BulkImportResult {
  succeeded: string[];
  failed: { sku: string; reason: string }[];
}

interface StoreContextValue {
  backend: Backend;
  paymentsEnabled: boolean;
  products: Product[];
  sortedProducts: Product[];
  cart: CartItem[];
  cartReady: boolean;
  cartCount: number;
  cartSubtotal: number;
  sortCriteria: SortCriteria;
  setSortCriteria: (c: SortCriteria) => void;

  toast: { message: string; visible: boolean };
  showToast: (message: string) => void;

  modals: Record<ModalName, boolean>;
  openModal: (name: ModalName) => void;
  closeModal: (name: ModalName) => void;

  quickViewId: string | null;
  openQuickView: (id: string) => void;
  closeQuickView: () => void;

  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;

  addToBag: (id: string, size?: string | null, quantity?: number, color?: string) => void;
  updateCartQty: (idx: number, delta: number) => void;
  removeFromCart: (idx: number) => void;
  clearCart: () => void;
  removePurchasedItems: (orderReference: string, items: PurchasedCartLine[]) => void;
  checkoutViaWhatsApp: () => void;
  /** Local demo mode only: the original simulated Paystack flow. */
  checkoutViaPaystack: () => void;
  /** Supabase mode: creates the order on the server and redirects to Paystack. Only returns on failure. */
  submitCheckout: (details: DeliveryDetails) => Promise<{ ok: false; message: string }>;

  adminOpen: boolean;
  openAdminGateway: () => void;
  closeAdminPortal: () => void;
  loginAdmin: (email: string, password: string) => Promise<void>;
  adminSignOut: () => Promise<void>;
  addProduct: (input: NewProductInput) => Promise<void>;
  importBulkProducts: (
    products: BulkProductDraft[],
    onProgress?: (completed: number, total: number, sku: string) => void,
  ) => Promise<BulkImportResult>;
  deleteProduct: (id: string) => Promise<void>;
  adjustStock: (id: string, delta: number, size?: string, color?: string) => Promise<void>;

  scrollToSizing: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

function readStorage<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

export function StoreProvider({
  children,
  initialProducts,
  backend,
  paymentsEnabled,
}: {
  children: ReactNode;
  initialProducts: Product[];
  backend: Backend;
  paymentsEnabled: boolean;
}) {
  const isSupabase = backend === "supabase";
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [sortCriteria, setSortCriteria] = useState<SortCriteria>("default");
  const [toast, setToast] = useState({ message: "Added to Cart", visible: false });
  const [modals, setModals] = useState<Record<ModalName, boolean>>({
    search: false,
    size: false,
    login: false,
    addProduct: false,
  });
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  // Refs always hold the latest value so rapid interactions never act on stale state.
  const productsRef = useRef<Product[]>(initialProducts);
  const cartRef = useRef<CartItem[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToast({ message, visible: true });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast((t) => ({ ...t, visible: false })), 3000);
  }, []);

  const setProductList = useCallback((next: Product[]) => {
    productsRef.current = next;
    setProducts(next);
  }, []);

  const commitCart = useCallback((next: CartItem[]) => {
    cartRef.current = next;
    setCart(next);
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable: cart still works for this session */
    }
  }, []);

  // Local demo mode: catalogue edits live in this browser's localStorage (as in the original storefront).
  const commitLocalProducts = useCallback(
    (next: Product[]) => {
      setProductList(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        showToast("Browser storage is full — try a smaller product image");
      }
    },
    [setProductList, showToast],
  );

  /** Supabase mode: reload the catalogue after a merchant change. */
  const refreshProducts = useCallback(async () => {
    const { data, error } = await getBrowserClient()
      .from("products")
      .select(PRODUCT_SELECT)
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) {
      showToast("Could not refresh the catalogue");
      return;
    }
    setProductList((data as unknown as ProductRow[]).map(mapProductRow));
  }, [setProductList, showToast]);

  useEffect(() => {
    if (!isSupabase) return;
    let lastRefresh = 0;
    const refreshWhenVisible = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (now - lastRefresh < 1500) return;
      lastRefresh = now;
      void refreshProducts();
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [isSupabase, refreshProducts]);

  // Load persisted cart (always) and local catalogue (demo mode only) after mount.
  useEffect(() => {
    if (!isSupabase) {
      const stored = readStorage<Product[]>(STORAGE_KEY);
      if (Array.isArray(stored)) setProductList(stored);
    }
    const storedCart = readStorage<CartItem[]>(CART_STORAGE_KEY);
    if (Array.isArray(storedCart)) {
      cartRef.current = storedCart;
      setCart(storedCart);
    }
    setCartReady(true);
  }, [isSupabase, setProductList]);

  // Supabase mode: restore a merchant session if one exists.
  useEffect(() => {
    if (!isSupabase) return;
    const sb = getBrowserClient();
    sb.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const { data: row } = await sb.from("admins").select("user_id").eq("user_id", data.session.user.id).maybeSingle();
      setAdminAuthenticated(Boolean(row));
    });
  }, [isSupabase]);

  // Supabase mode: drop bag lines whose product or size no longer exists.
  useEffect(() => {
    if (!isSupabase || cartRef.current.length === 0) return;
    const valid = cartRef.current.filter((item) => {
      const p = products.find((x) => x.id === item.id);
      return (
        p &&
        p.sizes.includes(item.size) &&
        (!p.variants || p.variants.some((variant) => variant.size === item.size && variant.color === (item.color ?? "")))
      );
    });
    if (valid.length !== cartRef.current.length) commitCart(valid);
  }, [isSupabase, products, cart, commitCart]);

  // ---------------- modals ----------------
  const openModal = useCallback((name: ModalName) => setModals((m) => ({ ...m, [name]: true })), []);
  const closeModal = useCallback((name: ModalName) => setModals((m) => ({ ...m, [name]: false })), []);
  const openQuickView = useCallback((id: string) => setQuickViewId(id), []);
  const closeQuickView = useCallback(() => setQuickViewId(null), []);
  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  // ---------------- cart ----------------
  const addToBag = useCallback(
    (id: string, size: string | null = null, quantity = 1, color?: string) => {
      if (!Number.isSafeInteger(quantity) || quantity < 1) {
        showToast("Choose a valid quantity");
        return;
      }

      const product = productsRef.current.find((p) => p.id === id);
      if (!product || product.stock <= 0) return;

      const defaultVariant = firstAvailableVariant(product);
      const chosenSize = size || defaultVariant.size || firstAvailableSize(product);
      const chosenColor = color ?? (size ? firstAvailableColor(product, chosenSize) : defaultVariant.color);
      const available = stockFor(product, chosenSize, chosenColor);
      if (available <= 0) {
        showToast(`${chosenSize} is sold out`);
        return;
      }
      const current = cartRef.current;
      const existing = current.find(
        (item) => item.id === id && item.size === chosenSize && (item.color ?? "") === chosenColor,
      );
      const remaining = available - (existing?.qty ?? 0);

      if (quantity > remaining) {
        showToast(remaining > 0 ? `Only ${remaining} available for ${chosenSize}` : "Maximum available inventory added");
        return;
      }

      if (existing) {
        commitCart(current.map((item) => (item === existing ? { ...item, qty: item.qty + quantity } : item)));
      } else {
        commitCart([
          ...current,
          {
            id: product.id,
            name: product.name,
            size: chosenSize,
            ...(chosenColor ? { color: chosenColor } : {}),
            price: product.price,
            image: product.image,
            qty: quantity,
          },
        ]);
      }
      showToast(
        `Added ${quantity} ${product.name} (${chosenSize}${chosenColor ? `, ${chosenColor}` : ""}) to Bag`,
      );
    },
    [commitCart, showToast],
  );

  const updateCartQty = useCallback(
    (idx: number, delta: number) => {
      const current = cartRef.current;
      const item = current[idx];
      if (!item) return;
      const product = productsRef.current.find((p) => p.id === item.id);
      const nextQty = item.qty + delta;
      if (nextQty <= 0) {
        commitCart(current.filter((_, i) => i !== idx));
      } else if (delta > 0 && product && nextQty > stockFor(product, item.size, item.color ?? "")) {
        showToast("Maximum available inventory reached");
      } else {
        commitCart(current.map((it, i) => (i === idx ? { ...it, qty: nextQty } : it)));
      }
    },
    [commitCart, showToast],
  );

  const removeFromCart = useCallback(
    (idx: number) => commitCart(cartRef.current.filter((_, i) => i !== idx)),
    [commitCart],
  );
  const clearCart = useCallback(() => commitCart([]), [commitCart]);
  const removePurchasedItems = useCallback(
    (orderReference: string, items: PurchasedCartLine[]) => {
      const fulfilledOrders = readStorage<unknown>(FULFILLED_ORDERS_STORAGE_KEY);
      if (Array.isArray(fulfilledOrders) && fulfilledOrders.includes(orderReference)) return;

      commitCart(removePurchasedCartItems(cartRef.current, items));
      try {
        const previous = Array.isArray(fulfilledOrders)
          ? fulfilledOrders.filter((value): value is string => typeof value === "string")
          : [];
        window.localStorage.setItem(
          FULFILLED_ORDERS_STORAGE_KEY,
          JSON.stringify([...previous, orderReference].slice(-100)),
        );
      } catch {
        // The cart update still applies for this session if storage is unavailable.
      }
    },
    [commitCart],
  );

  const checkoutViaWhatsApp = useCallback(() => {
    if (cartRef.current.length === 0) {
      showToast("Your bag is currently empty");
      return;
    }
    const url = buildWhatsAppOrderUrl(cartRef.current);
    if (!url) {
      showToast("WhatsApp support is not configured yet.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  }, [showToast]);

  const checkoutViaPaystack = useCallback(() => {
    const current = cartRef.current;
    if (current.length === 0) {
      showToast("Your bag is currently empty");
      return;
    }
    const amount = current.reduce((sum, item) => sum + item.price * item.qty, 0);
    const email = window.prompt(
      "Please enter your email address for order confirmation & receipt:",
      "client@example.ng",
    );
    if (!email) return;

    showToast("Initializing secure Paystack checkout gateway...");
    initiatePaystackPayment({ email, amount, cart: current }).then((result) => {
      if (result.status === "success") {
        commitCart([]);
        setCartOpen(false);
      }
    });
  }, [commitCart, showToast]);

  const submitCheckout = useCallback(
    async (details: DeliveryDetails) => {
      try {
        const res = await fetch("/api/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Only ids, sizes and quantities are sent. Prices are always worked out on the server.
          body: JSON.stringify({
            ...details,
            items: cartRef.current.map((i) => ({
              productId: i.id,
              size: i.size,
              color: i.color ?? "",
              qty: i.qty,
            })),
          }),
        });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.url) {
          window.location.href = json.url as string;
          return new Promise<never>(() => {}); // page is navigating away
        }
        if (res.status === 409) await refreshProducts();
        return { ok: false as const, message: (json?.error as string) ?? "Something went wrong. Please try again." };
      } catch {
        return { ok: false as const, message: "Network error. Please check your connection and try again." };
      }
    },
    [refreshProducts],
  );

  // ---------------- admin ----------------
  const openAdminGateway = useCallback(() => {
    if (!adminAuthenticated) setModals((m) => ({ ...m, login: true }));
    else setAdminOpen(true);
  }, [adminAuthenticated]);

  const closeAdminPortal = useCallback(() => setAdminOpen(false), []);

  const loginAdmin = useCallback(
    async (email: string, password: string) => {
      let ok = false;
      if (isSupabase) {
        const sb = getBrowserClient();
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (!error && data.user) {
          const { data: row } = await sb.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
          ok = Boolean(row);
          if (!ok) await sb.auth.signOut(); // a valid account that is not a merchant
        }
      } else {
        try {
          const res = await fetch("/api/admin/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          ok = res.ok;
        } catch {
          ok = false;
        }
      }
      if (ok) {
        setAdminAuthenticated(true);
        setModals((m) => ({ ...m, login: false }));
        setAdminOpen(true);
        showToast("Merchant Portal Unlocked");
      } else {
        showToast("Invalid credentials");
      }
    },
    [isSupabase, showToast],
  );

  const adminSignOut = useCallback(async () => {
    if (isSupabase) await getBrowserClient().auth.signOut();
    setAdminAuthenticated(false);
    setAdminOpen(false);
  }, [isSupabase]);

  const addProduct = useCallback(
    async (input: NewProductInput) => {
      const sizes =
        input.sizes.length > 0
          ? input.sizes
          : (CATEGORY_META[input.category]?.sizes.slice(0, 5) ?? ["S", "M", "L", "XL"]);

      if (!isSupabase) {
        const newProduct: Product = {
          id: "lh-" + Date.now().toString(36),
          slug: slugify(input.name),
          name: input.name,
          category: input.category,
          subcategory: input.subcategory,
          price: input.price,
          badge: input.badge,
          sizes,
          colors: input.colors,
          variants: sizes.flatMap((size) =>
            (input.colors.length > 0 ? input.colors : [""]).map((color) => ({
              size,
              color,
              stock: input.stock,
            })),
          ),
          stock: sizes.length * (input.colors.length || 1) * input.stock,
          image: input.imageDataUrl || placeholderFor(input.category, input.subcategory),
          ...(input.brand.trim() ? { brand: input.brand.trim() } : {}),
        };
        commitLocalProducts([newProduct, ...productsRef.current]);
        setModals((m) => ({ ...m, addProduct: false }));
        showToast("New Product Cataloged Successfully");
        return;
      }

      const sb = getBrowserClient();
      let imageUrl: string | null = null;
      if (input.imageFile) {
        const ext = (input.imageFile.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        const path = `${crypto.randomUUID()}.${ext}`;
        const up = await sb.storage.from("product-images").upload(path, input.imageFile, {
          contentType: input.imageFile.type || undefined,
        });
        if (up.error) {
          showToast("Image upload failed — please try again");
          return;
        }
        imageUrl = sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
      }

      const row = (slug: string) => ({
        slug,
        name: input.name,
        brand: input.brand.trim() || null,
        category: input.category,
        subcategory: input.subcategory || null,
        price_ngn: Math.round(input.price),
        badge: input.badge || null,
        image_url: imageUrl,
      });
      const base = slugify(input.name) || "product";
      let res = await sb.from("products").insert(row(base)).select("id").single();
      if (res.error?.code === "23505") {
        res = await sb
          .from("products")
          .insert(row(`${base}-${Math.random().toString(36).slice(2, 6)}`))
          .select("id")
          .single();
      }
      if (res.error || !res.data) {
        showToast("Could not save the product — are you signed in as a merchant?");
        return;
      }
      const variants = sizes.flatMap((size) =>
        (input.colors.length > 0 ? input.colors : [""]).map((color) => ({
          product_id: res.data.id,
          size,
          color,
          stock: Math.max(0, Math.round(input.stock)),
        })),
      );
      const v = await sb.from("product_variants").insert(variants);
      if (v.error) {
        await sb.from("products").delete().eq("id", res.data.id); // don't leave a product with no sizes
        showToast("Could not save the product sizes");
        return;
      }
      await refreshProducts();
      setModals((m) => ({ ...m, addProduct: false }));
      showToast("New Product Cataloged Successfully");
    },
    [commitLocalProducts, isSupabase, refreshProducts, showToast],
  );

  const importBulkProducts = useCallback(
    async (
      productsToImport: BulkProductDraft[],
      onProgress?: (completed: number, total: number, sku: string) => void,
    ): Promise<BulkImportResult> => {
      if (!isSupabase) {
        return {
          succeeded: [],
          failed: productsToImport.map(({ slug }) => ({
            sku: slug,
            reason: "Bulk product upload requires the connected Supabase merchant portal.",
          })),
        };
      }

      const sb = getBrowserClient();
      const result: BulkImportResult = { succeeded: [], failed: [] };
      for (const [index, product] of productsToImport.entries()) {
        let uploadedPath: string | null = null;
        try {
          let imageUrl: string | undefined;
          if (product.imageFile) {
            const extensionByType: Record<string, string> = {
              "image/jpeg": "jpg",
              "image/png": "png",
              "image/webp": "webp",
            };
            const extension = extensionByType[product.imageFile.type];
            if (!extension) throw new Error("The matched image must be a JPEG, PNG, or WebP file.");
            const path = `${crypto.randomUUID()}.${extension}`;
            const upload = await sb.storage.from("product-images").upload(path, product.imageFile, {
              contentType: product.imageFile.type,
              upsert: false,
            });
            if (upload.error) throw new Error(`Image upload failed: ${upload.error.message}`);
            uploadedPath = path;
            imageUrl = sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
          }

          const payload = {
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            category: product.category,
            subcategory: product.subcategory || null,
            price_ngn: product.price_ngn,
            badge: product.badge,
            ...(product.active === undefined ? {} : { active: product.active }),
            ...(imageUrl ? { image_url: imageUrl } : {}),
            variants: product.variants,
          };
          const { error } = await sb.rpc("admin_upsert_product", { p_product: payload });
          if (error) throw new Error(error.message);
          result.succeeded.push(product.slug);
        } catch (error) {
          let reason = error instanceof Error ? error.message : "An unexpected import error occurred.";
          if (uploadedPath) {
            try {
              const { error: cleanupError } = await sb.storage.from("product-images").remove([uploadedPath]);
              if (cleanupError) reason += ` The unused image could not be removed: ${cleanupError.message}`;
            } catch (cleanupError) {
              const message = cleanupError instanceof Error ? cleanupError.message : "unknown storage error";
              reason += ` The unused image could not be removed: ${message}`;
            }
          }
          result.failed.push({ sku: product.slug, reason });
        }
        onProgress?.(index + 1, productsToImport.length, product.slug);
      }

      if (result.succeeded.length > 0) await refreshProducts();
      return result;
    },
    [isSupabase, refreshProducts],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (!isSupabase) {
        commitLocalProducts(productsRef.current.filter((p) => p.id !== id));
        showToast("Product removed from catalog");
        return;
      }
      const { error } = await getBrowserClient().from("products").delete().eq("id", id);
      if (error) {
        showToast("Could not remove the product");
        return;
      }
      await refreshProducts();
      showToast("Product removed from catalog");
    },
    [commitLocalProducts, isSupabase, refreshProducts, showToast],
  );

  const adjustStock = useCallback(
    async (id: string, delta: number, size?: string, color = "") => {
      if (!isSupabase || !size) {
        commitLocalProducts(
          productsRef.current.map((product) => {
            if (product.id !== id) return product;
            if (!size || !product.variants) return { ...product, stock: Math.max(0, product.stock + delta) };
            const variants = product.variants.map((variant) =>
              variant.size === size && variant.color === color
                ? { ...variant, stock: Math.max(0, variant.stock + delta) }
                : variant,
            );
            return { ...product, variants, stock: variants.reduce((total, variant) => total + variant.stock, 0) };
          }),
        );
        return;
      }
      const { error } = await getBrowserClient().rpc("admin_adjust_variant_stock", {
        p_product: id,
        p_size: size,
        p_color: color,
        p_delta: delta,
      });
      if (error) {
        showToast("Could not update stock");
        return;
      }
      await refreshProducts();
    },
    [commitLocalProducts, isSupabase, refreshProducts, showToast],
  );

  const scrollToSizing = useCallback(() => {
    document.getElementById("sizing-pillar")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // ---------------- derived ----------------
  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortCriteria === "low-to-high") list.sort((a, b) => a.price - b.price);
    else if (sortCriteria === "high-to-low") list.sort((a, b) => b.price - a.price);
    else if (sortCriteria === "stock") list.sort((a, b) => b.stock - a.stock);
    return list;
  }, [products, sortCriteria]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.qty, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);

  const value: StoreContextValue = {
    backend,
    paymentsEnabled,
    products,
    sortedProducts,
    cart,
    cartReady,
    cartCount,
    cartSubtotal,
    sortCriteria,
    setSortCriteria,
    toast,
    showToast,
    modals,
    openModal,
    closeModal,
    quickViewId,
    openQuickView,
    closeQuickView,
    cartOpen,
    openCart,
    closeCart,
    addToBag,
    updateCartQty,
    removeFromCart,
    clearCart,
    removePurchasedItems,
    checkoutViaWhatsApp,
    checkoutViaPaystack,
    submitCheckout,
    adminOpen,
    openAdminGateway,
    closeAdminPortal,
    loginAdmin,
    adminSignOut,
    addProduct,
    importBulkProducts,
    deleteProduct,
    adjustStock,
    scrollToSizing,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
