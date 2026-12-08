import { POLICY as P } from "./policyConfig";

export interface FaqItem {
  q: string;
  a: string;
  more?: { href: string; label: string };
}
export interface FaqGroup {
  title: string;
  items: FaqItem[];
}

export const FAQ: FaqGroup[] = [
  {
    title: "Ordering & payment",
    items: [
      {
        q: "How do I place an order?",
        a: "Choose a product, pick your size, add it to your bag, then pay securely online with Paystack.",
      },
      {
        q: "What payment options do you accept?",
        a: "You pay on Paystack's secure payment page, which shows the options available to you, such as card or bank transfer.",
      },
      {
        q: "Is it safe to pay online?",
        a: "Yes. You enter your payment details on Paystack's secure page. We never see or store your card details.",
        more: { href: "/policies/privacy", label: "Read our Privacy Policy" },
      },
      {
        q: "I was charged but I did not see a confirmation. What should I do?",
        a: "Please wait a few minutes and check your email, including your spam folder. If you still have no confirmation, do not pay again. Contact us with the email you used and the time of payment.",
      },
      {
        q: "Will I get a confirmation?",
        a: "Yes. After payment you will see an order confirmation page, and we send a confirmation to the email address you gave us.",
      },
      {
        q: "Can I change or cancel my order?",
        a: "Contact us as soon as you can with your order number. If your order has not been dispatched yet, we can usually change or cancel it.",
      },
    ],
  },
  {
    title: "Sizing & fit",
    items: [
      {
        q: "How do I find my bra size?",
        a: "Use the Bra Size Matcher on our website. Measure around your ribcage just under your bust, then around the fullest part of your bust, and enter both measurements. It suggests your size and a sister size. Sizing can vary slightly between styles, so contact us if you would like advice.",
      },
      {
        q: "What is a sister size?",
        a: "A sister size is a different band and cup that fits about the same. If your usual size is sold out, try going up one band and down one cup (for example 34C to 36B), or down one band and up one cup (34C to 32D).",
      },
      {
        q: "How do I know which sizes are available?",
        a: "Each product shows its sizes. Sizes that are sold out are greyed out and cannot be added to your bag.",
      },
    ],
  },
  {
    title: "Delivery",
    items: [
      { q: "Where do you deliver?", a: "We deliver across Nigeria. We do not ship outside the country yet." },
      {
        q: "How long does delivery take?",
        a: `We prepare orders within ${P.processingTime}. After dispatch, delivery takes ${P.deliveryPortHarcourt} in Port Harcourt and nearby areas, and ${P.deliveryOtherStates} to other states.`,
        more: { href: "/policies/delivery", label: "Read our Delivery Policy" },
      },
      { q: "Do I pay for delivery?", a: P.deliveryFeeNote },
      {
        q: "Is the packaging discreet?",
        a: "Yes. Parcels are packed in plain packaging with no description of what is inside.",
      },
    ],
  },
  {
    title: "Returns & exchanges",
    items: [
      {
        q: "Can I return underwear?",
        a: `For hygiene reasons we cannot accept returns of panties, hosiery, swimwear, boxers, briefs or socks, or of any item that has been worn, washed or has lost its tags or hygiene seals. Unworn bras and sets with tags and seals intact can be returned within ${P.returnWindowDays} days of delivery.`,
        more: { href: "/policies/returns", label: "Read our Return Policy" },
      },
      {
        q: "Can I exchange for a different size?",
        a: `Yes, within ${P.exchangeWindowDays} days of delivery, as long as the item is unworn with its tags and seals intact and your size is in stock.`,
        more: { href: "/policies/exchanges", label: "Read our Exchange Policy" },
      },
      {
        q: "What if my item is faulty or wrong?",
        a: `Tell us within ${P.faultReportHours} hours of delivery and send photos. We will replace it or refund you, and we cover the return delivery.`,
      },
      {
        q: "When will I get my refund?",
        a: `Once we have received and checked an approved return, refunds take ${P.refundTime} to reach the card or bank account you paid with.`,
      },
    ],
  },
  {
    title: "Your information & contact",
    items: [
      {
        q: "What do you do with my personal details?",
        a: "We use them to process and deliver your order and to support you. We do not sell them, and we only share what is needed with Paystack, our couriers and the services that run the shop.",
        more: { href: "/policies/privacy", label: "Read our Privacy Policy" },
      },
      {
        q: "How can I contact you?",
        a: `Visit us at ${P.address}.${P.whatsapp ? ` You can also message us on WhatsApp at ${P.whatsapp}.` : ""}${P.email ? ` Email us at ${P.email}.` : ""}`,
      },
    ],
  },
];
