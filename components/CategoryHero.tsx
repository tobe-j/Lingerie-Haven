"use client";

import Link from "next/link";
import { CATEGORY_META } from "@/lib/data";
import { categoryHref } from "@/lib/routes";
import { SilkCorner } from "./SilkCorner";
import { useStore } from "./StoreProvider";

const SWITCHER: { category: string; label: string }[] = [
  { category: "Lingerie", label: "Lingerie" },
  { category: "Shapewear", label: "Shapewear" },
  { category: "Nightwear", label: "Nightwear" },
  { category: "Swimwear", label: "Swimwear" },
  { category: "Men’s wear", label: "Men’s wear" },
  { category: "Bath and Body", label: "Bath & Body" },
  { category: "Kids wear", label: "Kids wear" },
  { category: "Accessories", label: "Accessories" },
];

export function CategoryHero({ category, subcategory }: { category: string; subcategory: string }) {
  const { products } = useStore();
  const meta = CATEGORY_META[category] ?? {
    eyebrow: `${category} Boutique`,
    title: `Luxury ${category} Collection`,
    description: `Explore our curated ${category.toLowerCase()} collection priced in Nigerian Naira (₦).`,
    subcategories: [],
    sizes: ["XS", "S", "M", "L", "XL"],
  };
  const count = products.filter((p) => p.category.toLowerCase() === category.toLowerCase()).length;

  return (
    <section className="relative isolate overflow-hidden bg-gradient-to-r from-lh-plum via-lh-purple to-lh-purpleDark text-white py-12 sm:py-16 border-b border-lh-purple/40">
      <SilkCorner size="banner" layer="front" />
      <div className="absolute -top-20 -right-20 w-80 h-80 bg-lh-magenta/25 rounded-full blur-3xl pointer-events-none"></div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-lh-lavenderMid hover:text-white font-bold bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-sm transition-colors"
            >
              <span>← Back to All Collections</span>
            </Link>
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[11px] uppercase tracking-[0.25em] text-lh-magenta font-bold bg-white px-2.5 py-0.5 rounded-xs">
                {meta.eyebrow}
              </span>
              <span className="text-xs font-mono text-purple-200 bg-white/10 px-2.5 py-0.5 rounded-full">
                {count} {count === 1 ? "Piece" : "Pieces"}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-normal serif-title tracking-tight text-white">
              {subcategory !== "all" ? `${category} — ${subcategory}` : meta.title}
            </h1>
            <p className="text-xs sm:text-sm text-lh-lavenderMid/90 leading-relaxed font-light">{meta.description}</p>
          </div>

          {/* Category Quick Switcher Pills */}
          <div className="flex flex-wrap gap-2 bg-white/10 p-3 rounded-sm border border-white/15 backdrop-blur-xs self-start md:self-center max-w-md">
            {SWITCHER.map((item) => (
              <Link
                key={item.category}
                href={categoryHref(item.category)}
                data-hero-cat={item.category}
                className={
                  item.category === category
                    ? "hero-cat-btn px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold rounded-xs bg-lh-magenta text-white shadow"
                    : "hero-cat-btn px-3 py-1.5 text-[10px] uppercase tracking-widest font-bold rounded-xs text-purple-100 hover:bg-white/15 transition"
                }
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
