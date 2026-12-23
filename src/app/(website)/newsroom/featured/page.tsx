import type { Metadata } from "next";
import Link from "next/link";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Photo from "@/components/ui/Photo";
import Icon from "@/components/ui/Icon";
import { buildMetadata } from "@/lib/seo";
import { outline } from "@/lib/styles";

export const metadata: Metadata = buildMetadata({
  title: "Featured story",
  description: "Featured news story placeholder from the NUCFRLANMPE newsroom.",
  path: "/newsroom/featured/",
});

export default function FeaturedArticlePage() {
  return (
    <>
      <PageIntro
        title="[PLACEHOLDER] Featured story headline"
        label="Newsroom · Featured story"
        copy="[PLACEHOLDER] Publication date"
        backHref="/newsroom/"
        backLabel="Back to the newsroom"
      />
      <Reading>
        <article
          data-reveal-card
          className="overflow-hidden rounded-card border border-rule bg-white"
        >
          <div className="relative isolate aspect-[2.2] bg-forest">
            <Photo
              src="/union-news.webp"
              alt="Illustrative view of a factory floor"
              eager
              sizes="(max-width: 768px) 100vw, 800px"
            />
            <span className="absolute bottom-3 left-3 rounded-control bg-forest px-2 py-1 text-caption font-semibold text-white">
              [PLACEHOLDER] Illustrative photo
            </span>
          </div>
          <div className="p-5 sm:p-8">
            <p className="text-body text-muted">
              [PLACEHOLDER] Article summary and approved article text.
            </p>
            <Link className={`${outline} mt-6`} href="/newsroom/">
              <Icon name="left" size={17} />
              Back to the newsroom
            </Link>
          </div>
        </article>
      </Reading>
    </>
  );
}
