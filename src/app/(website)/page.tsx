import type { Metadata } from "next";
import Hero from "@/components/sections/Hero";
import Actions from "@/components/sections/Actions";
import Stats from "@/components/sections/Stats";
import SectionHeading from "@/components/layout/SectionHeading";
import SectorGrid from "@/components/sections/SectorGrid";
import LeadershipSection from "@/components/sections/LeadershipSection";
import NewsroomSection from "@/components/sections/NewsroomSection";
import Affiliations from "@/components/sections/Affiliations";
import { buildMetadata, SITE_NAME } from "@/lib/seo";
import { wrap } from "@/lib/styles";
import {
  getAffiliations,
  getHeroSlides,
  getLeadership,
  getNewsArticles,
  getNewsCategories,
  getNotices,
  getQuickActions,
  getSectors,
  getUnionStats,
} from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: SITE_NAME,
  path: "/",
});

export default async function HomePage() {
  const [
    slides,
    actions,
    stats,
    sectors,
    leadership,
    newsArticles,
    newsCategories,
    notices,
    affiliations,
  ] = await Promise.all([
    getHeroSlides(),
    getQuickActions(),
    getUnionStats(),
    getSectors(),
    getLeadership(),
    getNewsArticles(),
    getNewsCategories(),
    getNotices(),
    getAffiliations(),
  ]);

  return (
    <>
      <Hero slides={slides} />
      <Actions actions={actions} overlap />
      <Stats stats={stats} />
      <section className={`${wrap} py-12 sm:pt-32 sm:pb-16`} id="sectors">
        <SectionHeading
          label="Our sectors"
          title="Five industries. One union."
          copy="Explore the industries represented by NUCFRLANMPE."
        />
        <SectorGrid sectors={sectors} />
      </section>
      <LeadershipSection leadership={leadership} />
      <NewsroomSection
        newsArticles={newsArticles}
        newsCategories={newsCategories}
        notices={notices}
        home
      />
      <Affiliations affiliations={affiliations} />
    </>
  );
}
