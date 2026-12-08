import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyShell } from "@/components/PolicyShell";
import { POLICIES, POLICY_SLUGS, type PolicySlug } from "@/lib/policies";

export function generateStaticParams() {
  return POLICY_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const policy = POLICIES[slug as PolicySlug];
  return policy ? { title: `${policy.title} | LINGERIE HAVEN INTIMATES`, description: policy.summary } : {};
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const policy = POLICIES[slug as PolicySlug];
  if (!policy) notFound();

  return (
    <PolicyShell title={policy.title} intro={policy.intro} activeHref={`/policies/${policy.slug}`}>
      {policy.sections.map((section) => (
        <section key={section.heading}>
          <h2 className="serif-title text-2xl font-bold text-lh-purple">{section.heading}</h2>
          {section.paragraphs?.map((text) => (
            <p key={text} className="text-sm text-lh-ink leading-relaxed mt-3 max-w-2xl">
              {text}
            </p>
          ))}
          {section.bullets && (
            <ul className="list-disc pl-5 marker:text-lh-magenta space-y-1.5 text-sm text-lh-ink leading-relaxed mt-3 max-w-2xl">
              {section.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </PolicyShell>
  );
}
