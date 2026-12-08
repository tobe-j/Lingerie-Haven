import { whatsappUrl } from "@/lib/config";
import { POLICY } from "@/lib/policyConfig";
import { Icon } from "./Icon";

export function StoreLocation() {
  const whatsappHref = whatsappUrl(
    "Hello%20Lingerie%20Haven,%20I%20would%20like%20to%20inquire%20about%20item%20availability%20at%20your%20Port%20Harcourt%20store.",
  );
  return (
    <section
      id="store-location"
      className="scroll-mt-28 bg-white py-10 sm:py-16 border-t border-lh-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-4 sm:space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-lh-lavender border border-lh-border rounded-full">
            <Icon name="map-pin" className="w-3.5 h-3.5 text-lh-magenta" />
            <span className="text-[11px] uppercase tracking-[0.2em] text-lh-purple font-bold">
              Agora Mall · Port Harcourt
            </span>
          </div>

          <h2 className="text-2xl sm:text-4xl serif-title font-bold text-lh-purple">
            Visit the Boutique
          </h2>

          <p className="hidden sm:block text-xs sm:text-sm text-lh-muted leading-relaxed">
            Visit our Port Harcourt boutique to explore the collection in
            person, check sizing, and speak with our team.
          </p>

          <div className="space-y-3 sm:space-y-4 sm:pt-2 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-lh-lavender flex items-center justify-center shrink-0 mt-0.5 text-lh-purple">
                <Icon name="navigation" className="w-4 h-4" />
              </div>
              <div>
                <strong className="block text-lh-purple uppercase tracking-wider text-xs">
                  Store Address
                </strong>
                <span className="text-lh-muted">{POLICY.address}</span>
              </div>
            </div>
          </div>

          <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row sm:flex-wrap gap-3 sm:gap-4">
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(POLICY.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] justify-center px-6 py-3 bg-lh-purple hover:bg-lh-magenta text-white text-xs tracking-widest uppercase font-bold transition-all shadow rounded-sm flex items-center gap-2"
            >
              <Icon name="map" className="w-4 h-4" /> Get Directions on Google
              Maps
            </a>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] justify-center px-6 py-3 border border-lh-purple text-lh-purple hover:bg-lh-lavender text-xs tracking-widest uppercase font-bold transition-colors rounded-sm flex items-center gap-2"
              >
                <Icon name="message-circle" className="w-4 h-4" /> Message us on
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
