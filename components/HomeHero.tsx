"use client";

import { SafeImg } from "./SafeImg";
import { useStore } from "./StoreProvider";

export function HomeHero() {
  const { openModal } = useStore();
  return (
    <section
      id="home-hero"
      className="relative isolate overflow-hidden bg-lh-plum text-white py-9 sm:py-16 border-b border-lh-purple/30"
    >
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center">
        <div className="lg:col-span-7 space-y-4 sm:space-y-6">
          <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-lh-lavenderMid font-semibold">
            Lingerie Haven Intimates
          </p>

          <h1 className="text-4xl sm:text-6xl font-normal serif-title tracking-tight leading-[1.08] text-white">
            Feel beautiful
            <br />
            <span className="italic font-light text-white/75">
              in every layer.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-lh-lavenderMid/90 leading-relaxed max-w-xl font-light">
            Lingerie, sleepwear, and everyday essentials selected for comfort,
            fit, and confidence.
          </p>

          <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-4 pt-1">
            <a
              href="#catalog"
              className="min-h-12 px-3 sm:px-8 py-3.5 text-center bg-white hover:bg-lh-lavender text-lh-plum text-[10px] sm:text-xs tracking-[0.12em] sm:tracking-[0.2em] uppercase font-bold transition-colors rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-lh-plum"
            >
              Shop the Collection
            </a>
            <button
              onClick={() => openModal("size")}
              className="min-h-12 px-3 sm:px-8 py-3.5 text-center border border-white/40 bg-transparent text-white text-[10px] sm:text-xs tracking-[0.12em] sm:tracking-[0.2em] uppercase hover:bg-white/10 transition-colors font-semibold rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Find Your Bra Size
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative">
          <div className="relative w-full max-w-xs mx-auto sm:max-w-sm lg:max-w-none">
            <div className="aspect-[4/5] overflow-hidden rounded-sm border border-white/15 shadow-xl bg-lh-plum">
              <SafeImg
                src="/hero-lingerie-jaycee.jpg"
                alt="Model wearing a black lingerie set"
                className="w-full h-full object-cover object-[center_40%]"
                fallback="https://placehold.co/800x1000/3A205C/FFFFFF?text=Lingerie+Haven+Intimates"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
