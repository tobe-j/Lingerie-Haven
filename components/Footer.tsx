"use client";

import Link from "next/link";
import { StackedLogo } from "./Logos";
import { categoryHref } from "@/lib/routes";
import { whatsappUrl } from "@/lib/config";
import { POLICY } from "@/lib/policyConfig";
import { FOOTER_LINKS } from "@/lib/policyLinks";
import { useStore } from "./StoreProvider";

export function Footer() {
  const { openModal, openAdminGateway } = useStore();
  const whatsappHref = whatsappUrl();
  return (
    <footer className="bg-lh-lavender border-t border-lh-border pt-10 sm:pt-14 pb-8 sm:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-5 gap-x-6 gap-y-8 md:gap-10 pb-8 sm:pb-10 border-b border-lh-border">
        <div className="col-span-2 md:col-span-2 flex flex-row items-center gap-4 sm:gap-6">
          <div className="bg-white border border-lh-border rounded-md p-2.5 shadow-xs shrink-0">
            <StackedLogo className="h-20 sm:h-32 w-auto" ariaLabel="LH Intimates Official Logo" />
          </div>
          <div className="space-y-2">
            <h4 className="serif-title text-xl sm:text-2xl font-bold text-lh-purple">LINGERIE HAVEN INTIMATES</h4>
            <p className="text-xs font-bold text-lh-magenta tracking-wider uppercase">
              Unleash Your Inner Confidence
            </p>
            <p className="text-xs text-lh-muted leading-relaxed max-w-sm">
              A considered edit of lingerie, nightwear, and everyday essentials, with online ordering and in-store
              support.
            </p>
          </div>
        </div>

        <div>
          <h5 className="text-xs uppercase tracking-[0.2em] font-bold text-lh-purple mb-4">Collections</h5>
          <ul className="space-y-0.5 sm:space-y-2.5 text-xs text-lh-muted">
            <li>
              <Link href={categoryHref("Lingerie")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Lingerie &amp; Bras
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Shapewear")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Shapewear
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Nightwear")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Nightwear
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Swimwear")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Swimwear
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Men’s wear")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Men’s wear
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Bath and Body")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Bath &amp; Body
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Kids wear")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Kids wear
              </Link>
            </li>
            <li>
              <Link href={categoryHref("Accessories")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Accessories
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs uppercase tracking-[0.2em] font-bold text-lh-purple mb-4">Policies &amp; Help</h5>
          <ul className="space-y-0.5 sm:space-y-2.5 text-xs text-lh-muted">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="col-span-2 md:col-span-1">
          <h5 className="text-xs uppercase tracking-[0.2em] font-bold text-lh-purple mb-4">Client Care</h5>
          <ul className="space-y-0.5 sm:space-y-2.5 text-xs text-lh-muted">
            <li>
              <button onClick={() => openModal("size")} className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta">
                Bra Size Calculator
              </button>
            </li>
            {whatsappHref && (
              <li>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1.5 sm:py-0 hover:text-lh-magenta"
                >
                  WhatsApp VIP Concierge
                </a>
              </li>
            )}
            <li>
              <button onClick={openAdminGateway} className="hover:text-lh-purple font-semibold">
                Merchant Admin Portal
              </button>
            </li>
            <li className="pt-1 text-[11px] text-lh-purple font-semibold">Store: {POLICY.address}</li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-lh-muted gap-3">
        <p>© 2026 LINGERIE HAVEN INTIMATES. All rights reserved.</p>
        <p className="text-lh-purple font-semibold">
          Prices in Nigerian Naira (₦) • Port Harcourt Retail Store, Rivers State
        </p>
      </div>
    </footer>
  );
}
