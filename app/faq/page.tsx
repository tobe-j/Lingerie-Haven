import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { FAQ } from "@/lib/faq";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | LINGERIE HAVEN INTIMATES",
  description: "Answers about ordering, sizing, delivery, returns and your information.",
};

export default function FaqPage() {
  return (
    <PolicyShell
      title="Frequently Asked Questions"
      intro="Quick answers to the questions we are asked most. Can't find yours? Message us and we will help."
      activeHref="/faq"
    >
      {FAQ.map((group) => (
        <section key={group.title}>
          <h2 className="serif-title text-2xl font-bold text-lh-purple">{group.title}</h2>
          <div className="mt-3 border-t border-lh-border max-w-2xl">
            {group.items.map((item) => (
              <details key={item.q} className="group border-b border-lh-border">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none py-4 text-sm font-semibold text-lh-purple hover:text-lh-magenta [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-lh-magenta text-lg leading-none transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <div className="pb-4 text-sm text-lh-ink leading-relaxed">
                  <p>{item.a}</p>
                  {item.more && (
                    <p className="mt-2">
                      <Link
                        href={item.more.href}
                        className="text-lh-magenta font-semibold underline underline-offset-2"
                      >
                        {item.more.label}
                      </Link>
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </PolicyShell>
  );
}
