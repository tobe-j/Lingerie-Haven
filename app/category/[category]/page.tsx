import { notFound } from "next/navigation";
import { CATEGORY_META } from "@/lib/data";
import { categoryToSlug, slugToCategory } from "@/lib/routes";
import { StorefrontPage } from "@/components/StorefrontPage";

export function generateStaticParams() {
  return Object.keys(CATEGORY_META).map((c) => ({ category: categoryToSlug(c) }));
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sub?: string | string[] }>;
}) {
  const { category: slug } = await params;
  const { sub } = await searchParams;

  const category = slugToCategory(slug);
  if (!category) notFound();

  const subcategory = typeof sub === "string" && sub ? sub : "all";
  return <StorefrontPage category={category} subcategory={subcategory} />;
}
