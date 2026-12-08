import Link from "next/link";
import type { ReactNode } from "react";
import { whatsappUrl } from "@/lib/config";
import { FOOTER_LINKS } from "@/lib/policyLinks";
import { contactLines, POLICY } from "@/lib/policyConfig";
import { SilkCorner } from "./SilkCorner";
import { Footer } from "./Footer";

/** Shared page frame for the policy pages and the FAQ: side menu, silk drape, contact box and footer. */
export function PolicyShell({
  title,
  intro,
  activeHref,
  children,
}: {
  title: string;
  intro: string;
  activeHref: string;
  children: ReactNode;
}) {
  const whatsappHref = whatsappUrl("Hello%20Lingerie%20Haven%20Intimates,%20I%20have%20a%20question.");
  return (
    <>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 text-[11px] uppercase tracking-widest text-lh-muted flex items-center gap-2">
        <Link href="/" className="hover:text-lh-purple">
          Home
        </Link>
        <span className="text-lh-magenta">/</span>
        <span className="text-lh-purple font-bold">{title}</span>
      </div>

      <main className="relative isolate overflow-hidden border-t border-lh-border bg-white">
        <SilkCorner />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid md:grid-cols-[210px_1fr] gap-10">
          <aside>
            <p className="text-[10px] uppercase tracking-[0.25em] text-lh-magenta font-bold mb-3">Client Care</p>
            <nav aria-label="Policies and help" className="flex md:flex-col flex-wrap gap-x-5 gap-y-2 text-xs">
              {FOOTER_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={link.href === activeHref ? "page" : undefined}
                  className={
                    link.href === activeHref
                      ? "font-bold text-lh-purple border-b-2 md:border-b-0 md:border-l-2 border-lh-magenta md:pl-3 pb-0.5 md:pb-0"
                      : "font-medium text-lh-muted hover:text-lh-purple md:pl-3.5"
                  }
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </aside>

          <article className="min-w-0">
            <span className="text-[10px] uppercase tracking-[0.25em] text-lh-magenta font-bold">
              {POLICY.businessName}
            </span>
            <h1 className="serif-title text-4xl sm:text-5xl font-bold text-lh-purple mt-1">{title}</h1>
            <p className="text-[11px] uppercase tracking-widest text-lh-muted mt-2">
              Last updated {POLICY.lastUpdated}
            </p>
            <p className="text-sm text-lh-ink leading-relaxed mt-6 max-w-2xl">{intro}</p>

            <div className="mt-8 space-y-9">{children}</div>

            <section className="mt-12 bg-lh-lavender/80 border border-lh-border rounded-sm p-5 sm:p-6">
              <h2 className="serif-title text-xl font-bold text-lh-purple">Questions? We are happy to help</h2>
              <ul className="mt-3 space-y-1 text-sm text-lh-ink">
                {contactLines().map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-4 px-5 py-2.5 bg-lh-purple text-white text-[10px] font-bold uppercase tracking-widest rounded-sm hover:bg-lh-magenta transition"
                >
                  Message us on WhatsApp
                </a>
              )}
            </section>
          </article>
        </div>
      </main>
      <Footer />
    </>
  );
}
