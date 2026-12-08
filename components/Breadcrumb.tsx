import Link from "next/link";

export function Breadcrumb({ category, subcategory }: { category: string; subcategory: string }) {
  const isAll = category === "all";
  const current = isAll ? "All Collections" : subcategory !== "all" ? `${category} / ${subcategory}` : category;

  return (
    <div className="border-b border-lh-border/70 bg-lh-lavender/50">
      <nav
        aria-label="Breadcrumb"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 text-[11px] text-lh-muted flex items-center justify-between gap-4"
      >
        <ol className="min-w-0 flex items-center gap-2">
          <li>
            <Link href="/" className="hover:text-lh-purple focus-visible:outline-none focus-visible:underline">
              Home
            </Link>
          </li>
          <li aria-hidden="true" className="text-lh-magenta">/</li>
          <li aria-current="page" className="truncate text-lh-purple font-semibold">
            {current}
          </li>
        </ol>
        {!isAll && (
          <Link
            href="/"
            className="shrink-0 text-[10px] font-bold text-lh-magenta hover:text-lh-purple tracking-wide focus-visible:outline-none focus-visible:underline"
          >
            ← All Collections
          </Link>
        )}
      </nav>
    </div>
  );
}
