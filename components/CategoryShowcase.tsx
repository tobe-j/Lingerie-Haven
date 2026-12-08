import Link from "next/link";
import { Icon } from "./Icon";
import { SafeImg } from "./SafeImg";
import { categoryHref } from "@/lib/routes";

export function CategoryShowcase() {
  return (
    <section
      id="category-showcase"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-14 pb-2 sm:pb-4"
    >
      <div className="flex items-end justify-between mb-4 sm:mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl serif-title font-semibold text-lh-purple">
            Shop by Category
          </h2>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {/* 1. Lingerie Card */}
        <Link
          href={categoryHref("Lingerie")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/hero-lingerie.png"
            alt="Lingerie Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Lingerie
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 2. Shapewear Card */}
        <Link
          href={categoryHref("Shapewear")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-white"
        >
          <SafeImg
            src="/shapewear.png"
            alt="Shapewear Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Shapewear
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 3. Nightwear Card */}
        <Link
          href={categoryHref("Nightwear")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/nightwear.png"
            alt="Nightwear Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Nightwear
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 4. Swimwear Card */}
        <Link
          href={categoryHref("Swimwear")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/swimwear.png"
            alt="Swimwear Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Swimwear
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 5. Men's wear Card */}
        <Link
          href={categoryHref("Men’s wear")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/mens-wear.png"
            alt="Men's wear Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Men’s wear
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 6. Bath and Body Card */}
        <Link
          href={categoryHref("Bath and Body")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/bath-and-body.png"
            alt="Bath and Body Collection"
            className="w-full h-full object-cover object-[center_45%]"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Bath &amp; Body
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 7. Kids wear Card */}
        <Link
          href={categoryHref("Kids wear")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/placeholders/kids-wear.svg"
            alt="Kids wear Collection"
            className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Kids wear
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>

        {/* 8. Accessories Card */}
        <Link
          href={categoryHref("Accessories")}
          className="group relative aspect-[4/3] overflow-hidden rounded-sm border border-lh-border cursor-pointer shadow-xs bg-lh-plum"
        >
          <SafeImg
            src="/accessories.png"
            alt="Accessories Collection"
            className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
            fallback="/placeholders/default.svg"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lh-plum/90 via-lh-plum/30 to-transparent"></div>
          <div className="absolute bottom-3.5 left-3 right-3 flex items-end justify-between gap-2 text-white">
            <div>
              <h3 className="font-script text-[clamp(0.9375rem,4.8vw,1.25rem)] sm:text-[clamp(1.125rem,2.5vw,2.25rem)] font-normal leading-tight whitespace-nowrap">
                Accessories
              </h3>
            </div>
            <span className="w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full bg-white/15 group-hover:bg-lh-magenta flex items-center justify-center transition-colors">
              <Icon name="arrow-right" className="w-3.5 h-3.5" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
