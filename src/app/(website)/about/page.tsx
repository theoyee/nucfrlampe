import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import LeadershipSection from "@/components/sections/LeadershipSection";
import Affiliations from "@/components/sections/Affiliations";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { outline, panel } from "@/lib/styles";
import {
  getAffiliations,
  getAimsAndObjectives,
  getLeadership,
} from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "About the union",
  description:
    "Learn about NUCFRLANMPE's history since 1996, aims and objectives, leadership, and guiding principle of peace and labour justice.",
  path: "/about/",
});

export default async function AboutPage() {
  const [objectives, leadership, affiliations] = await Promise.all([
    getAimsAndObjectives(),
    getLeadership(),
    getAffiliations(),
  ]);

  return (
    <>
      <PageIntro
        title="About the union"
        label="Who we are · Our history · Our purpose"
        copy="A national voice for workers in Nigeria's chemical, footwear, rubber, leather and non-metallic products industries, united by the principles of peace and labour justice."
      />

      <Reading maxWidth="100%">
        <section data-reveal-card className={`${panel} mb-6`}>
          <p className="text-label font-bold uppercase tracking-widest text-union">
            Who we are
          </p>

          <h2 className="mt-3 text-section-title font-bold tracking-tight">
            One union. Five industries. A shared purpose.
          </h2>

          <p className="mt-4 text-body leading-relaxed text-muted">
            The National Union of Chemical, Footwear, Rubber, Leather and
            Non-Metallic Products Employees (NUCFRLANMPE) is a national trade
            union representing workers across five interconnected industrial
            sectors in Nigeria.
          </p>

          <p className="mt-4 text-body leading-relaxed text-muted">
            The union exists to promote the welfare, interests and collective
            representation of workers, while advancing the principles of
            fairness, dignity, solidarity and justice in the world of work.
          </p>

          <p className="mt-4 text-body leading-relaxed text-muted">
            Guided by its motto, &ldquo;Peace and Labour Justice&rdquo;,
            NUCFRLANMPE recognises the importance of constructive industrial
            relations, responsible representation and the protection of
            workers&apos; legitimate interests.
          </p>

          <Link href="/sectors/" className={`${outline} mt-5`}>
            Explore our five industries
            <Icon name="arrow" size={17} />
          </Link>
        </section>

        <section data-reveal-card className={`${panel} mb-6`}>
          <p className="text-label font-bold uppercase tracking-widest text-union">
            Our history
          </p>

          <h2 className="mt-3 text-section-title font-bold tracking-tight">
            Built on unity. Established in 1996.
          </h2>

          <p className="mt-4 text-body leading-relaxed text-muted">
            The history of NUCFRLANMPE is rooted in the coming together of
            organised labour interests within Nigeria&apos;s industrial
            workforce.
          </p>

          <p className="mt-4 text-body leading-relaxed text-muted">
            In 1996, the union was established through the merger of two
            existing trade unions. This merger brought the represented
            industrial interests together under one national union, creating a
            unified structure for collective representation and engagement.
          </p>

          <p className="mt-4 text-body leading-relaxed text-muted">
            Since its formation, the union&apos;s institutional identity has
            centred on representing workers in the chemical, footwear, rubber,
            leather and non-metallic products industries.
          </p>

          <p className="mt-4 text-body leading-relaxed text-muted">
            Today, NUCFRLANMPE maintains its National Secretariat in Ogun State
            and is affiliated with the Nigeria Labour Congress (NLC) and
            IndustriALL Global Union.
          </p>

          <div className="mt-7 border-l-2 border-union pl-5">
            <p className="text-2xl font-bold text-union">1996</p>
            <p className="mt-1 text-label font-semibold">
              Establishment of NUCFRLANMPE
            </p>
            <p className="mt-2 text-label leading-relaxed text-muted">
              Formed through the merger of two trade unions.
            </p>
          </div>
        </section>

        <section
          id="objectives"
          data-reveal-card
          className={`${panel} mb-6 scroll-mt-32`}
        >
          <p className="text-label font-bold uppercase tracking-widest text-union">
            Our aims and objectives
          </p>

          <h2 className="mt-3 text-section-title font-bold tracking-tight">
            Advancing workers&apos; interests and welfare.
          </h2>

          <p className="mt-4 text-body leading-relaxed text-muted">
            NUCFRLANMPE&apos;s work is guided by the broader principles of
            organised labour, workers&apos; welfare, collective representation
            and industrial justice.
          </p>

          <div data-reveal-group className="mt-7 grid gap-6 sm:grid-cols-2">
            {objectives.map((item) => (
              <article
                key={item.number}
                data-reveal-item
                className="flex gap-4"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-control bg-mist text-label font-bold text-union">
                  {item.number}
                </span>

                <div>
                  <h3 className="font-bold tracking-tight">{item.title}</h3>
                  <p className="mt-2 text-label leading-relaxed text-muted">
                    {item.copy}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section
          data-reveal-card
          className="relative isolate overflow-hidden rounded-card bg-forest px-6 py-10 text-white sm:px-10 sm:py-14"
        >
          <p className="text-label font-bold uppercase tracking-widest text-[#aed7bd]">
            Our guiding principle
          </p>

          <h2 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Peace and Labour Justice.
          </h2>

          <p className="mt-4 max-w-xl text-body leading-relaxed text-[#eaf5ef]">
            A commitment to fairness, dignity, solidarity and constructive
            industrial relations in the pursuit of a better working environment
            for all.
          </p>
        </section>
      </Reading>

      <LeadershipSection leadership={leadership} />
      <Affiliations affiliations={affiliations} />
    </>
  );
}
