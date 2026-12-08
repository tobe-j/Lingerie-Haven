"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CATEGORY_META } from "@/lib/data";
import { categoryHref, slugToCategory } from "@/lib/routes";
import { Icon } from "./Icon";
import { WideLogo } from "./Logos";
import { useStore } from "./StoreProvider";

interface NavItem {
  category: string;
  label: string;
  /** Dropdown menu width / alignment classes (identical to the original markup). */
  dropdown?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    category: "Lingerie",
    label: "Lingerie",
    dropdown: "left-0 top-full pt-2 z-50 w-48",
  },
  { category: "Shapewear", label: "Shapewear" },
  { category: "Nightwear", label: "Nightwear" },
  { category: "Swimwear", label: "Swimwear" },
  {
    category: "Men’s wear",
    label: "Men’s wear",
    dropdown: "left-0 top-full pt-2 z-50 w-44",
  },
  {
    category: "Bath and Body",
    label: "Bath & Body",
    dropdown: "left-0 top-full pt-2 z-50 w-48",
  },
  {
    category: "Kids wear",
    label: "Kids wear",
    dropdown: "right-0 top-full pt-2 z-50 w-48",
  },
  {
    category: "Accessories",
    label: "Accessories",
    dropdown: "right-0 top-full pt-2 z-50 w-48",
  },
];

const PILL_ACTIVE =
  "cat-pill font-bold text-lh-purple whitespace-nowrap border-b-2 border-lh-magenta pb-0.5 flex items-center gap-1";
const PILL_INACTIVE =
  "cat-pill font-semibold text-lh-muted hover:text-lh-purple whitespace-nowrap transition-colors flex items-center gap-1";

export function Header() {
  const pathname = usePathname();
  const { openModal, openCart, cartCount, openAdminGateway } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => setMobileMenuOpen(false), [pathname]);

  const match = pathname.match(/^\/category\/([^/]+)/);
  const activeCategory = match ? (slugToCategory(match[1]) ?? "all") : "all";

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-lh-border shadow-2xs">
      {/* Tier 1: Brand Logo & Action Utilities */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3 group shrink-0"
        >
          <div className="bg-white border border-lh-border/70 rounded-md px-2 py-1 shadow-2xs">
            <WideLogo className="h-11 sm:h-12 w-auto" />
          </div>
          <div className="hidden md:flex flex-col border-l border-lh-border pl-3">
            <span className="text-sm lg:text-base tracking-[0.18em] uppercase font-bold serif-title text-lh-purple leading-none">
              LINGERIE HAVEN
            </span>
            <span className="text-[10px] tracking-[0.2em] uppercase font-bold text-lh-magenta mt-1">
              Intimates
            </span>
          </div>
        </Link>

        {/* Right Action Utilities */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              openModal("search");
            }}
            className="grid h-10 w-10 place-items-center rounded-sm text-lh-purple hover:bg-lh-lavender hover:text-lh-magenta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            title="Search Products"
            aria-label="Search"
          >
            <Icon name="search" className="w-5 h-5" />
          </button>

          <Link
            href="/#store-location"
            className="hidden md:flex items-center gap-1.5 text-[11px] tracking-wider uppercase py-2 px-3 rounded-sm text-lh-purple hover:bg-lh-lavender transition-colors font-semibold"
          >
            <Icon name="map-pin" className="w-3.5 h-3.5 text-lh-magenta" />
            <span>Store Location</span>
          </Link>

          <button
            onClick={() => {
              setMobileMenuOpen(false);
              openCart();
            }}
            className="relative grid h-10 w-10 place-items-center rounded-sm text-lh-purple hover:bg-lh-lavender hover:text-lh-magenta transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            aria-label="Shopping Cart"
          >
            <Icon name="shopping-bag" className="w-5 h-5" />
            <span className="absolute -top-0.5 -right-0.5 bg-lh-magenta text-white font-mono text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
              {cartCount}
            </span>
          </button>

          <button
            onClick={openAdminGateway}
            className="hidden xl:inline-flex min-h-10 items-center px-2 text-[10px] uppercase tracking-[0.12em] font-semibold text-lh-muted hover:text-lh-purple transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta rounded-sm"
          >
            Merchant Portal
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="xl:hidden grid h-10 w-10 place-items-center rounded-sm text-lh-purple hover:bg-lh-lavender transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-controls="mobile-navigation"
            aria-expanded={mobileMenuOpen}
          >
            <Icon
              name={mobileMenuOpen ? "close" : "menu"}
              className="h-5 w-5"
            />
          </button>
        </div>
      </div>

      {/* Tier 2: Category Navigation Bar with Subcategory Hover Dropdowns */}
      <nav
        className="hidden xl:block border-t border-lh-border bg-lh-lavender relative"
        aria-label="Category Navigation"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-start lg:justify-center overflow-x-auto lg:overflow-visible no-scrollbar gap-5 xl:gap-7 py-2.5 text-[11px] tracking-[0.14em] uppercase">
          <Link
            href="/"
            data-cat="all"
            aria-current={activeCategory === "all" ? "page" : undefined}
            className={
              activeCategory === "all"
                ? "cat-pill font-bold text-lh-purple whitespace-nowrap border-b-2 border-lh-magenta pb-0.5"
                : "cat-pill font-semibold text-lh-muted hover:text-lh-purple whitespace-nowrap transition-colors"
            }
          >
            All Items
          </Link>

          {NAV_ITEMS.map((item) => {
            const subs = CATEGORY_META[item.category]?.subcategories ?? [];
            const pillClass =
              activeCategory === item.category ? PILL_ACTIVE : PILL_INACTIVE;

            if (!item.dropdown || subs.length === 0) {
              return (
                <Link
                  key={item.category}
                  href={categoryHref(item.category)}
                  data-cat={item.category}
                  aria-current={
                    activeCategory === item.category ? "page" : undefined
                  }
                  className={`${pillClass} py-1`}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <div key={item.category} className="relative nav-dropdown py-1">
                <Link
                  href={categoryHref(item.category)}
                  data-cat={item.category}
                  aria-current={
                    activeCategory === item.category ? "page" : undefined
                  }
                  className={pillClass}
                >
                  <span>{item.label}</span>
                  <Icon name="chevron-down" className="w-3 h-3" />
                </Link>
                <div
                  className={`nav-dropdown-menu opacity-0 invisible translate-y-1 transition-all duration-200 hidden lg:block absolute ${item.dropdown}`}
                >
                  <div className="bg-white border border-lh-border rounded-sm shadow-xl py-2 flex flex-col text-[11px] tracking-wider">
                    {subs.map((sub) => (
                      <Link
                        key={sub}
                        href={categoryHref(item.category, sub)}
                        className="text-left px-4 py-2 text-lh-ink hover:bg-lh-lavender hover:text-lh-magenta font-medium"
                      >
                        {sub}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}

          <Link
            href="/#sizing-pillar"
            className="text-lh-magenta hover:text-lh-purple font-bold whitespace-nowrap flex items-center gap-1 py-1"
          >
            <Icon name="sparkles" className="w-3.5 h-3.5" /> Sizing
          </Link>
        </div>
      </nav>

      <nav
        id="mobile-navigation"
        className={`xl:hidden grid overflow-hidden border-t transition-[grid-template-rows,border-color] duration-300 ease-out motion-reduce:transition-none ${
          mobileMenuOpen
            ? "grid-rows-[1fr] border-lh-border"
            : "grid-rows-[0fr] border-transparent"
        }`}
        aria-label="Mobile navigation"
        aria-hidden={!mobileMenuOpen}
        inert={!mobileMenuOpen}
      >
        <div
          className={`min-h-0 overflow-hidden transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none ${
            mobileMenuOpen
              ? "translate-y-0 opacity-100"
              : "-translate-y-2 opacity-0"
          }`}
        >
          <div className="max-h-[70vh] overflow-y-auto max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-11 flex items-center px-3 bg-lh-lavender text-lh-purple text-xs font-semibold rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta"
              >
                All collections
              </Link>
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.category}
                  href={categoryHref(item.category)}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={
                    activeCategory === item.category ? "page" : undefined
                  }
                  className={`min-h-11 flex items-center px-3 text-xs font-semibold rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lh-magenta ${
                    activeCategory === item.category
                      ? "bg-lh-purple text-white"
                      : "bg-lh-lavender text-lh-purple hover:bg-lh-lavenderMid"
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-lh-border pt-4">
              <Link
                href="/#sizing-pillar"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-10 px-3 inline-flex items-center gap-2 text-xs font-semibold text-lh-purple hover:bg-lh-lavender rounded-sm"
              >
                <Icon name="sparkles" className="h-4 w-4 text-lh-magenta" /> Bra
                sizing guide
              </Link>
              <Link
                href="/#store-location"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-10 px-3 inline-flex items-center gap-2 text-xs font-semibold text-lh-purple hover:bg-lh-lavender rounded-sm"
              >
                <Icon name="map-pin" className="h-4 w-4 text-lh-magenta" />{" "}
                Store location
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openAdminGateway();
                }}
                className="min-h-10 px-3 text-xs font-semibold text-lh-purple hover:bg-lh-lavender rounded-sm"
              >
                Merchant portal
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
