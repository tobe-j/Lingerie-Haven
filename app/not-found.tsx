import Link from "next/link";

export default function NotFound() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
      <p className="text-lh-muted text-xs uppercase tracking-widest mb-4">This collection could not be found.</p>
      <Link
        href="/"
        className="inline-block px-5 py-2.5 bg-lh-purple text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-lh-magenta transition"
      >
        Back to All Collections
      </Link>
    </main>
  );
}
