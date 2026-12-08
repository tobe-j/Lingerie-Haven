import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";
import { Toast } from "@/components/Toast";
import { Header } from "@/components/Header";
import { AdminPortal } from "@/components/AdminPortal";
import { AddProductModal } from "@/components/AddProductModal";
import { AdminLoginModal } from "@/components/AdminLoginModal";
import { ProductQuickView } from "@/components/ProductQuickView";
import { SearchModal } from "@/components/SearchModal";
import { CartDrawer } from "@/components/CartDrawer";
import { SizeMatcherModal } from "@/components/SizeMatcherModal";
import { getProducts } from "@/lib/catalog";
import { paymentsConfigured, supabaseConfigured } from "@/lib/supabase/env";

// The catalogue comes from the database on every request, so merchant changes show up immediately.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lingerie Haven Intimates | Lingerie, Sleepwear & More",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const products = await getProducts();
  const backend = supabaseConfigured() ? "supabase" : "local";
  return (
    <html lang="en-NG" className="scroll-smooth">
      <head>
        {/* Google Fonts: Cormorant Garamond, Plus Jakarta Sans & Great Vibes (same request as the original) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400;1,600&family=Great+Vibes&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        id="top"
        className="antialiased selection:bg-lh-magenta selection:text-white overflow-x-hidden min-h-screen flex flex-col justify-between"
      >
        <StoreProvider initialProducts={products} backend={backend} paymentsEnabled={paymentsConfigured()}>
          <Toast />
          <div>
            <Header />
            {children}
          </div>
          <AdminPortal />
          <AddProductModal />
          <AdminLoginModal />
          <ProductQuickView />
          <SearchModal />
          <CartDrawer />
          <SizeMatcherModal />
        </StoreProvider>
      </body>
    </html>
  );
}
