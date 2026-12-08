import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ } from "@/lib/faq";
import { POLICIES, POLICY_SLUGS } from "@/lib/policies";
import { FOOTER_LINKS } from "@/lib/policyLinks";
import { contactLines, POLICY } from "@/lib/policyConfig";
import { WHATSAPP_NUMBER, whatsappUrl } from "@/lib/config";
import { formatInternational } from "@/lib/phone";

const root = path.resolve(__dirname, "..");
const allText = () =>
  [
    ...POLICY_SLUGS.flatMap((s) => {
      const p = POLICIES[s];
      return [
        p.title,
        p.intro,
        ...p.sections.flatMap((x) => [x.heading, ...(x.paragraphs ?? []), ...(x.bullets ?? [])]),
      ];
    }),
    ...FAQ.flatMap((g) => g.items.flatMap((i) => [i.q, i.a])),
    ...contactLines(),
  ].join("\n");

describe("policy pages", () => {
  it("cover returns, exchanges, delivery and privacy, each with real content", () => {
    expect(POLICY_SLUGS.sort()).toEqual(["delivery", "exchanges", "privacy", "returns"]);
    for (const slug of POLICY_SLUGS) {
      const p = POLICIES[slug];
      expect(p.title.length).toBeGreaterThan(5);
      expect(p.intro.length).toBeGreaterThan(40);
      expect(p.sections.length).toBeGreaterThanOrEqual(5);
      for (const s of p.sections)
        expect((s.paragraphs?.length ?? 0) + (s.bullets?.length ?? 0), s.heading).toBeGreaterThan(0);
    }
  });

  it("never shows a broken placeholder", () => {
    const text = allText();
    expect(text).not.toMatch(/undefined|null|\[object|\{\{|\$\{|NaN/);
  });

  it("uses the numbers from the config file, so editing it updates the whole site", () => {
    expect(POLICIES.returns.sections[0].paragraphs?.[0]).toContain(`${POLICY.returnWindowDays} days`);
    expect(POLICIES.exchanges.sections[0].paragraphs?.[0]).toContain(`${POLICY.exchangeWindowDays} days`);
    expect(POLICIES.delivery.sections.map((s) => s.bullets?.join()).join()).toContain(POLICY.deliveryPortHarcourt);
    expect(JSON.stringify(POLICIES.returns)).toContain(POLICY.refundTime);
    expect(JSON.stringify(FAQ)).toContain(POLICY.processingTime);
  });

  it("returns and exchanges list the hygiene items that cannot be taken back", () => {
    for (const slug of ["returns", "exchanges"] as const) {
      expect(JSON.stringify(POLICIES[slug])).toMatch(/Panties/);
      expect(JSON.stringify(POLICIES[slug])).toMatch(/Swimwear/);
    }
  });

  it("is honest about what the shop actually does", () => {
    const privacy = JSON.stringify(POLICIES.privacy);
    expect(privacy).toContain("Paystack");
    expect(privacy).toContain("Nigeria Data Protection");
    expect(privacy).toMatch(/never seen or stored by us/);
    expect(JSON.stringify(POLICIES.delivery)).toContain(POLICY.deliveryFeeNote);
  });

  it("has contact details on every page", () => {
    expect(contactLines().join()).toContain(POLICY.address);
    expect(contactLines().join()).not.toContain("2348000000000");
    expect(POLICY.whatsapp).toBe(formatInternational(WHATSAPP_NUMBER));
    expect(contactLines().join()).toContain(`WhatsApp: ${POLICY.whatsapp}`);
    expect(whatsappUrl()).toBe(`https://wa.me/${WHATSAPP_NUMBER}`);
    expect(formatInternational("2348012345678")).toBe("+234 801 234 5678");
  });
});

describe("FAQ", () => {
  it("has grouped, unique questions with answers", () => {
    const questions = FAQ.flatMap((g) => g.items.map((i) => i.q));
    expect(FAQ.length).toBeGreaterThanOrEqual(4);
    expect(questions.length).toBeGreaterThanOrEqual(15);
    expect(new Set(questions).size).toBe(questions.length);
    for (const g of FAQ) for (const i of g.items) expect(i.a.length, i.q).toBeGreaterThan(20);
  });
  it("only links to pages that exist", () => {
    for (const g of FAQ)
      for (const i of g.items) if (i.more) expect(FOOTER_LINKS.map((l) => l.href)).toContain(i.more.href);
  });
});

describe("footer links", () => {
  it("are exactly the five requested pages, and each has a route", () => {
    expect(FOOTER_LINKS.map((l) => l.label)).toEqual([
      "Return Policy",
      "Exchange Policy",
      "Delivery Policy",
      "Frequently Asked Questions",
      "Privacy Policy",
    ]);
    for (const link of FOOTER_LINKS) {
      const slug = link.href.split("/").pop()!;
      const hasRoute =
        link.href === "/faq"
          ? existsSync(path.join(root, "app/faq/page.tsx"))
          : existsSync(path.join(root, "app/policies/[slug]/page.tsx")) && POLICY_SLUGS.includes(slug as never);
      expect(hasRoute, link.href).toBe(true);
    }
  });
});

describe("header and silk decoration", () => {
  it("the header no longer has the WhatsApp VIP button", () => {
    const header = readFileSync(path.join(root, "components/Header.tsx"), "utf8");
    expect(header).not.toMatch(/WhatsApp VIP/i);
    expect(header).not.toMatch(/wa\.me|whatsappUrl/);
  });
  it("the silk artwork exists, is decorative and makes no external requests", () => {
    const svg = readFileSync(path.join(root, "public/silk/silk-corner.svg"), "utf8");
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
    expect(svg).not.toMatch(/<image|<script|href=/); // pure vector, nothing to fetch or run
    expect(svg.length).toBeLessThan(12_000); // stays light on slow phone connections
  });
  it("the silk component is behind or over content without ever catching clicks", () => {
    const component = readFileSync(path.join(root, "components/SilkCorner.tsx"), "utf8");
    expect(component).toContain("pointer-events-none");
    expect(component).toContain('aria-hidden="true"');
  });
  it("the earlier floral decoration is gone", () => {
    expect(existsSync(path.join(root, "components/FloralCorner.tsx"))).toBe(false);
    expect(existsSync(path.join(root, "public/florals"))).toBe(false);
  });
});
