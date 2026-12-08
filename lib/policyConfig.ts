import { WHATSAPP_NUMBER } from "./config";
import { formatInternational } from "./phone";

/**
 * EDIT THIS FILE to match how the business really works. Every policy page and the FAQ read from here,
 * so changing a number below updates the whole website.
 */
export const POLICY = {
  businessName: "Lingerie Haven Intimates",
  lastUpdated: "24 November 2026",
  address: "AGORA MALL, NUMBER 118 WOJI ROAD, GRA, PH.",
  /** Set NEXT_PUBLIC_CONTACT_EMAIL in .env.local to show an email address on the policy pages. */
  email: (process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "").trim(),
  whatsapp: WHATSAPP_NUMBER ? formatInternational(WHATSAPP_NUMBER) : null,

  /** Days after delivery within which an eligible item can be returned. */
  returnWindowDays: 7,
  /** Days after delivery within which an eligible item can be exchanged. */
  exchangeWindowDays: 7,
  /** Hours after delivery to report a faulty, damaged or wrong item. */
  faultReportHours: 48,
  /** How long a refund takes once an approved return has reached us. */
  refundTime: "5 to 10 business days",

  /** Time to prepare an order after payment is confirmed. */
  processingTime: "1 to 2 business days",
  deliveryPortHarcourt: "1 to 3 business days",
  deliveryOtherStates: "3 to 7 business days",
  /** Explains delivery fees. The online checkout currently charges item prices only. */
  deliveryFeeNote:
    "Prices on this website are for the items only. If a delivery fee applies to your location, we confirm the amount with you by phone or email before we dispatch your order.",
};

/** Contact lines shown at the bottom of each policy page. */
export function contactLines(): string[] {
  return [
    ...(POLICY.whatsapp ? [`WhatsApp: ${POLICY.whatsapp}`] : []),
    ...(POLICY.email ? [`Email: ${POLICY.email}`] : []),
    `Visit us: ${POLICY.address}`,
  ];
}
