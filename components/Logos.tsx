import Image from "next/image";

export function WideLogo({ className = "h-11 w-auto" }: { className?: string }) {
  return <Image src="/logo-wide.jpg" alt="LH Intimates Logo" width={959} height={768} className={className} />;
}

export function StackedLogo({
  className = "h-24 w-auto",
  ariaLabel = "LH Intimates Stacked Logo",
}: {
  className?: string;
  ariaLabel?: string;
}) {
  return <Image src="/logo-stacked.jpg" alt={ariaLabel} width={768} height={1085} className={className} />;
}
