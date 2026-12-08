import { POLICY as P } from "./policyConfig";

export type PolicySlug = "returns" | "exchanges" | "delivery" | "privacy";

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface Policy {
  slug: PolicySlug;
  title: string;
  summary: string;
  intro: string;
  sections: PolicySection[];
}

const HYGIENE_ITEMS = [
  "Panties, panty sets and hosiery / tights",
  "Swimwear (including bikini bottoms and one-piece swimsuits)",
  "Boxers, briefs and socks",
  "Any item that has been worn, washed, altered or damaged after delivery",
  "Any item without its original tags, hygiene seals or packaging",
  "Bath and body products once opened or used",
];

export const POLICIES: Record<PolicySlug, Policy> = {
  returns: {
    slug: "returns",
    title: "Return Policy",
    summary: "What can be returned, how to start a return, and how refunds work.",
    intro: `We want you to love what you order. Because intimate wear is personal, some items cannot be returned once they have left our hands, for hygiene reasons. This page explains what can be returned and how.`,
    sections: [
      {
        heading: "What you can return",
        paragraphs: [
          `You can ask to return an item within ${P.returnWindowDays} days of delivery if all of the following are true:`,
        ],
        bullets: [
          "It is unworn, unwashed and unaltered",
          "It still has its original tags attached",
          "Any hygiene seal, liner or sticker is still in place",
          "It is in its original packaging",
        ],
      },
      {
        heading: "What we cannot take back",
        paragraphs: ["To protect every customer's health and privacy, we cannot accept returns of:"],
        bullets: HYGIENE_ITEMS,
      },
      {
        heading: "Faulty, damaged or wrong items",
        paragraphs: [
          `If your order arrives faulty, damaged or not what you ordered, please tell us within ${P.faultReportHours} hours of delivery and send clear photos of the item and the packaging.`,
          "We will replace the item or refund you, and we cover the cost of returning it. This applies to every item, including the ones listed above as non-returnable.",
        ],
      },
      {
        heading: "How to start a return",
        bullets: [
          "Contact us with your order number. It appears in your confirmation email and on your order page.",
          "Tell us which item you want to return and why. For a fault or wrong item, include your photos.",
          "Wait for our reply. We will confirm whether the return is approved and tell you where to send it. Please do not send anything back before we approve it.",
        ],
      },
      {
        heading: "Refunds",
        paragraphs: [
          `Once we have received and checked your approved return, we refund the price of the item to the card or bank account you paid with. Please allow ${P.refundTime} for the money to reach you, as timing depends on your bank.`,
          "Delivery fees, where you paid one, are refunded only when the return is because of our mistake or a faulty item.",
        ],
      },
      {
        heading: "Return delivery costs",
        paragraphs: [
          "If you return an item because of fit or because you changed your mind, you pay for sending it back. If the item is faulty, damaged or wrong, we pay.",
          "Please package the item securely and keep your proof of postage until we confirm we have received it.",
        ],
      },
    ],
  },

  exchanges: {
    slug: "exchanges",
    title: "Exchange Policy",
    summary: "How to swap an item for a different size or colour.",
    intro: `The right fit matters. If your item does not fit, you can exchange it for another size or colour, subject to the conditions below.`,
    sections: [
      {
        heading: "Eligible exchanges",
        paragraphs: [
          `You can request an exchange within ${P.exchangeWindowDays} days of delivery for the same item in a different size or colour, as long as:`,
        ],
        bullets: [
          "The item is unworn, unwashed and unaltered",
          "Its original tags, hygiene seals and packaging are intact",
          "The size or colour you want is in stock",
        ],
      },
      {
        heading: "Items we cannot exchange",
        paragraphs: ["For hygiene reasons, we cannot exchange:"],
        bullets: HYGIENE_ITEMS,
      },
      {
        heading: "How to request an exchange",
        bullets: [
          "Contact us with your order number and the size or colour you would like.",
          "We check that it is available and confirm with you before you send anything back.",
          "Once we have received and checked the original item, we send out the replacement.",
        ],
      },
      {
        heading: "Price differences",
        paragraphs: [
          "If the new item costs more, you pay the difference before we send it. If it costs less, we refund the difference to the payment method you used.",
        ],
      },
      {
        heading: "Delivery costs",
        paragraphs: [
          "For exchanges because of fit or preference, you cover the delivery costs in both directions. If the item you received was faulty, damaged or wrong, we cover them.",
        ],
      },
      {
        heading: "If your size is not available",
        paragraphs: [
          "If the size or colour you want is out of stock, you can choose a different item. If the item qualifies for a return, you can ask for a refund instead. See our Return Policy.",
        ],
      },
    ],
  },

  delivery: {
    slug: "delivery",
    title: "Delivery Policy",
    summary: "Where we deliver, how long it takes, and how your parcel is packed.",
    intro: `We deliver across Nigeria, and we pack every order discreetly. This page explains how and when your order reaches you.`,
    sections: [
      {
        heading: "Where we deliver",
        paragraphs: ["We currently deliver to addresses within Nigeria. We do not yet ship outside the country."],
      },
      {
        heading: "Processing time",
        paragraphs: [
          `We prepare orders within ${P.processingTime} after your payment is confirmed. Orders confirmed on weekends or public holidays are processed on the next business day.`,
        ],
      },
      {
        heading: "Delivery times",
        bullets: [
          `Port Harcourt and nearby areas: ${P.deliveryPortHarcourt} after dispatch`,
          `Other states: ${P.deliveryOtherStates} after dispatch`,
          "Remote or hard-to-reach areas can take longer. We will tell you if that applies to you.",
        ],
        paragraphs: [
          "These are estimates, not guarantees. Delays can happen because of weather, road conditions or courier issues.",
        ],
      },
      {
        heading: "Delivery fees",
        paragraphs: [P.deliveryFeeNote],
      },
      {
        heading: "Discreet packaging",
        paragraphs: [
          "Your parcel is packed in plain packaging with no description of what is inside. Only the delivery details you gave us appear on the outside.",
        ],
      },
      {
        heading: "Staying in touch",
        paragraphs: [
          "We contact you by phone or email when your order is dispatched and when it is close to you. Please make sure the phone number and address you give us are correct and that you can be reached.",
        ],
      },
      {
        heading: "If we cannot reach you",
        paragraphs: [
          "If the courier cannot reach you after a few attempts, we will contact you to arrange another delivery. A further delivery fee may apply.",
        ],
      },
      {
        heading: "When your parcel arrives",
        paragraphs: [
          `Please check your parcel when it arrives. If an item is missing, damaged or not what you ordered, tell us within ${P.faultReportHours} hours of delivery with photos, and we will put it right. See our Return Policy.`,
        ],
      },
    ],
  },

  privacy: {
    slug: "privacy",
    title: "Privacy Policy",
    summary: "What personal information we collect, why, and the choices you have.",
    intro: `${P.businessName} respects your privacy. This policy explains what personal information we collect when you use our website or order from us, how we use it, and your rights. We handle personal data in line with Nigerian data protection law, including the Nigeria Data Protection Act 2023.`,
    sections: [
      {
        heading: "Who we are",
        paragraphs: [
          `${P.businessName}, ${P.address}. You can contact us using the details at the bottom of this page.`,
        ],
      },
      {
        heading: "What we collect",
        bullets: [
          "Order details: your name, email address, phone number, delivery address and city, and what you ordered",
          "Payment information: we receive a payment reference and the amount from Paystack. Your card or bank details are entered on Paystack's secure page and are never seen or stored by us",
          "Messages and other communications you send to our team",
          "Technical information: basic server logs and your IP address, which we use for security. For limiting repeated checkout attempts we store only a scrambled (hashed) version of it",
          "Your bag: the items in your shopping bag are saved in your own browser so they are still there when you return",
        ],
      },
      {
        heading: "How we use it",
        bullets: [
          "To process, deliver and support your order, including confirming your payment",
          "To send you your order confirmation and updates about your order",
          "To handle returns, exchanges and complaints",
          "To keep the shop secure and prevent fraud and abuse",
          "To meet our legal, tax and accounting obligations",
        ],
        paragraphs: [
          "We do not sell your personal information. We will only send you promotional messages if you ask us to or agree to receive them.",
        ],
      },
      {
        heading: "Our lawful reasons",
        paragraphs: [
          "We use your information because it is needed to carry out your order (contract), because the law requires it, because we have a genuine business reason that does not override your rights (such as security), or because you agreed (consent), for example if you opt in to promotions.",
        ],
      },
      {
        heading: "Who we share it with",
        paragraphs: ["We share only what is needed, with companies that help us run the shop:"],
        bullets: [
          "Paystack, to take and confirm payments",
          "Our website database and hosting providers, which store order and product records",
          "Our email provider, which sends your order confirmation",
          "Couriers and delivery partners, who need your name, phone number and address to deliver",
          "Authorities, courts or regulators, when the law requires us to",
        ],
      },
      {
        heading: "Keeping it safe",
        paragraphs: [
          "Our website uses encrypted connections, and access to order records is limited to authorised people. No system is completely secure, so we cannot promise absolute security, but we work to protect your information and act quickly if something goes wrong.",
        ],
      },
      {
        heading: "How long we keep it",
        paragraphs: [
          "We keep order records for as long as we need them to handle your order, returns and complaints, and to meet accounting and legal obligations. After that we delete or anonymise them.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: ["You can ask us to:"],
        bullets: [
          "Tell you what personal information we hold about you and give you a copy",
          "Correct information that is wrong or out of date",
          "Delete your information, where the law allows",
          "Limit or object to how we use it",
          "Stop sending you promotional messages, at any time",
        ],
      },
      {
        heading: "Complaints",
        paragraphs: [
          "If you are unhappy with how we handle your information, please contact us first so we can put it right. You also have the right to complain to the Nigeria Data Protection Commission.",
        ],
      },
      {
        heading: "Cookies, browser storage and third parties",
        paragraphs: [
          "We use your browser's storage to keep your shopping bag, and to keep merchants signed in. We do not use advertising trackers. Our pages load fonts from Google Fonts and some pictures from other image hosts, which means your browser contacts those services when you visit.",
        ],
      },
      {
        heading: "Children",
        paragraphs: [
          "Our shop is for adults. We sell children's clothing for parents and guardians to buy, and we do not knowingly collect personal information from children.",
        ],
      },
      {
        heading: "Changes to this policy",
        paragraphs: [
          `We may update this policy from time to time. The date at the top of this page shows when it was last changed.`,
        ],
      },
    ],
  },
};

export const POLICY_SLUGS = Object.keys(POLICIES) as PolicySlug[];
