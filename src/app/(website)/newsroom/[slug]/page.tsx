import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageIntro from "@/components/layout/PageIntro";
import Reading from "@/components/layout/Reading";
import Photo from "@/components/ui/Photo";
import Icon from "@/components/ui/Icon";
import { getAdminFromSessionCookie, hasPermission } from "@/lib/auth";
import { buildMetadata } from "@/lib/seo";
import { outline } from "@/lib/styles";
import { getNewsArticleBySlug, getNewsArticles } from "@/services/content";

export const dynamicParams = true;

export async function generateStaticParams() {
  const articles = await getNewsArticles();
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getNewsArticleBySlug(slug);

  if (!article) {
    return buildMetadata({
      title: "Article not found",
      path: `/newsroom/${slug}/`,
      noIndex: true,
    });
  }

  return buildMetadata({
    title: article.title,
    description: article.excerpt,
    path: `/newsroom/${article.slug}/`,
    image: article.image,
  });
}

function renderContentBlock(block: string, index: number) {
  if (block.startsWith("## ")) {
    return (
      <h2
        key={`${index}-h2`}
        className="pt-2 font-display text-card-title font-bold text-forest"
      >
        {block.slice(3)}
      </h2>
    );
  }
  if (block.startsWith("> ")) {
    return (
      <blockquote
        key={`${index}-quote`}
        className="border-l-4 border-union bg-mist/50 py-2 pr-4 pl-4 text-body italic leading-7 text-forest"
      >
        {block.slice(2)}
      </blockquote>
    );
  }
  if (block.split("\n").every((line) => line.trim().startsWith("- "))) {
    return (
      <ul key={`${index}-ul`} className="list-disc space-y-1.5 pl-6 text-body leading-7 text-muted">
        {block.split("\n").map((line, liIdx) => (
          <li key={liIdx}>{line.trim().slice(2)}</li>
        ))}
      </ul>
    );
  }
  return (
    <p key={`${index}-p`} className="text-body leading-7 text-muted">
      {block}
    </p>
  );
}

export default async function NewsArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}) {
  const { slug } = await params;
  const { preview } = await searchParams;

  let allowDraftPreview = false;
  if (preview === "1") {
    const admin = await getAdminFromSessionCookie().catch(() => null);
    allowDraftPreview = Boolean(admin && hasPermission(admin, "newsroom.view"));
  }

  const article = await getNewsArticleBySlug(slug, { allowDraftPreview });

  if (!article) {
    notFound();
  }

  const isPreview = Boolean(
    allowDraftPreview && article.status && article.status !== "published",
  );

  return (
    <>
      {isPreview ? (
        <div className="border-b border-[#c78b1b]/30 bg-[#fef8eb] px-4 py-2.5 text-center text-xs font-semibold text-[#754d00]">
          Preview mode — this article is currently <strong>{article.status}</strong>{" "}
          and not visible to the public.
        </div>
      ) : null}
      <PageIntro
        title={article.title}
        label={`Newsroom · ${article.category}`}
        copy={`${article.date} · ${article.author}`}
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
              src={article.image}
              alt={article.title}
              eager
              sizes="(max-width: 768px) 100vw, 800px"
            />
          </div>
          <div className="space-y-4 p-5 sm:p-8">
            <p className="text-body font-medium leading-relaxed text-ink">
              {article.excerpt}
            </p>
            {article.content.map((block, index) =>
              renderContentBlock(block, index),
            )}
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
