import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import LeadershipSection from "@/components/sections/LeadershipSection";
import Affiliations from "@/components/sections/Affiliations";
import Reading from "@/components/layout/Reading";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { outline, panel, primary } from "@/lib/styles";
import { getAffiliations, getLeadership } from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "National leadership",
  description:
    "Meet the national leadership guiding NUCFRLANMPE's advocacy for workers' rights, welfare, and industrial relations in Nigeria.",
  path: "/leadership/",
});

export default async function LeadershipPage() {
  const [leadership, affiliations] = await Promise.all([
    getLeadership(),
    getAffiliations(),
  ]);

  return (
    <>
      <PageIntro
        title="National leadership"
        label="Leadership and governance"
        copy="Discover the leadership, structure and institutional responsibilities that guide the union."
      />

      <LeadershipSection leadership={leadership} showHeadingLink={false} />

      <Reading maxWidth="100%">
        <section data-reveal-card className={panel}>
          <p className="text-label font-bold uppercase tracking-widest text-union">
            Institutional purpose
          </p>
          <h2 className="mt-3 text-section-title font-bold tracking-tight">
            Peace and Labour Justice.
          </h2>
          <p className="mt-4 max-w-3xl text-body leading-relaxed text-muted">
            Guided by its motto, &ldquo;Peace and Labour Justice&rdquo;,
            NUCFRLANMPE promotes constructive industrial relations, responsible
            representation and the protection of workers&apos; legitimate
            interests across its five industrial sectors.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/about/" className={primary}>
              About the union
              <Icon name="arrow" size={17} />
            </Link>
            <Link href="/contact/" className={outline}>
              Contact the secretariat
            </Link>
          </div>
        </section>
      </Reading>

      <Affiliations affiliations={affiliations} />
    </>
  );
}
