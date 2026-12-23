import type { Metadata } from "next";
import PageIntro from "@/components/layout/PageIntro";
import NewsroomSection from "@/components/sections/NewsroomSection";
import { buildMetadata } from "@/lib/seo";
import {
  getNewsArticles,
  getNewsCategories,
  getNotices,
} from "@/services/content";

export const metadata: Metadata = buildMetadata({
  title: "Newsroom",
  description:
    "Find NUCFRLANMPE statements, union news, press releases, industrial relations updates, and official notices.",
  path: "/newsroom/",
});

export default async function NewsroomPage() {
  const [newsArticles, newsCategories, notices] = await Promise.all([
    getNewsArticles(),
    getNewsCategories(),
    getNotices(),
  ]);

  return (
    <>
      <PageIntro
        title="Newsroom"
        label="News & notices"
        copy="Find union statements, news and official notices."
      />
      <div className="pt-9">
        <NewsroomSection
          newsArticles={newsArticles}
          newsCategories={newsCategories}
          notices={notices}
        />
      </div>
    </>
  );
}
