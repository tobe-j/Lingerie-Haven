import { Breadcrumb } from "./Breadcrumb";
import { HomeHero } from "./HomeHero";
import { CategoryShowcase } from "./CategoryShowcase";
import { Catalog } from "./Catalog";
import { SizingPillar } from "./SizingPillar";
import { StoreLocation } from "./StoreLocation";
import { Footer } from "./Footer";

/**
 * One storefront view. `category="all"` is the home page; any other value is a dedicated
 * category page (optionally narrowed to a subcategory). Section order matches the original.
 */
export function StorefrontPage({ category, subcategory = "all" }: { category: string; subcategory?: string }) {
  const isHome = category === "all";
  return (
    <>
      {!isHome && <Breadcrumb category={category} subcategory={subcategory} />}
      {isHome && <HomeHero />}
      {isHome && <CategoryShowcase />}
      {/* key resets the size filter whenever the category or subcategory changes, as in the original */}
      <Catalog key={`${category}::${subcategory}`} category={category} subcategory={subcategory} />
      {isHome && <SizingPillar />}
      {isHome && <StoreLocation />}
      <Footer />
    </>
  );
}
