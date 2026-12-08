// Sizes: width on phones / tablets / desktops. The artwork's height follows from its aspect ratio.
const SIZES = {
  hero: "w-[132px] sm:w-[230px] lg:w-[340px]",
  page: "w-[110px] sm:w-[150px] lg:w-[210px]",
  /** For short dark banners (category pages) where the quick-switch pills sit close to the corner. */
  banner: "w-[84px] sm:w-[116px] lg:w-[136px]",
} as const;

/**
 * The white satin drape from the top-right corner of the relaunch poster. Purely decorative: it ignores clicks and is
 * hidden from screen readers. The parent must be `relative isolate overflow-hidden`.
 * `layer="front"` lets it hang over a picture; `layer="back"` keeps it behind the content.
 */
export function SilkCorner({
  size = "page",
  layer = "back",
  className = "",
}: {
  size?: keyof typeof SIZES;
  layer?: "front" | "back";
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      data-silk
      className={`pointer-events-none select-none absolute top-0 right-0 bg-no-repeat bg-contain ${
        layer === "front" ? "z-10" : "-z-10"
      } ${SIZES[size]} ${className}`}
      style={{
        backgroundImage: "url(/silk/silk-corner.svg)",
        aspectRatio: "560 / 640",
      }}
    />
  );
}
