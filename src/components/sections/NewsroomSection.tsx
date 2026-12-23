"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { NewsArticle, NewsCategory, NoticeItem } from "@/types/site";
import Icon from "@/components/ui/Icon";
import Photo from "@/components/ui/Photo";
import NoticeList from "@/components/sections/NoticeList";
import { eyebrow, outline, panel, primary, wrap } from "@/lib/styles";

export default function NewsroomSection({
  newsArticles,
  newsCategories,
  notices,
  home = false,
}: {
  newsArticles: NewsArticle[];
  newsCategories: NewsCategory[];
  notices: NoticeItem[];
  home?: boolean;
}) {
  const [activeCategory, setActiveCategory] = useState<NewsCategory>("All");
  const [search, setSearch] = useState("");

  const featured = newsArticles.find((article) => article.featured);

  const articles = useMemo(() => {
    return newsArticles.filter((article) => {
      const matchesCategory =
        activeCategory === "All" || article.category === activeCategory;

      const matchesSearch =
        `${article.title} ${article.excerpt} ${article.category}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesCategory && matchesSearch && !article.featured;
    });
  }, [newsArticles, activeCategory, search]);

  const displayedArticles = home ? articles.slice(0, 3) : articles;

  return (
    <section className={home ? "py-12 sm:py-16" : "pb-16"}>
      <div className={wrap}>
        {home && (
          <div
            data-reveal-card
            className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8"
          >
            <div>
              <p className={eyebrow}>
                <span className="h-0.5 w-5 bg-union" />
                Newsroom
              </p>
              <h2 className="mt-2 font-bold leading-[1.05] tracking-[-0.05em] text-forest text-section-title sm:text-[42px]">
                News &amp; notices
              </h2>
            </div>
            <Link href="/newsroom/" className={outline}>
              Visit the newsroom
              <Icon name="arrow" size={17} />
            </Link>
          </div>
        )}

        {featured && (
          <article
            data-reveal-card
            className="group mb-10 overflow-hidden rounded-card border border-rule bg-white shadow-card"
          >
            <div className="grid md:grid-cols-2">
              <Link
                href={`/newsroom/${featured.slug}/`}
                className="relative isolate block min-h-[250px] overflow-hidden bg-forest md:min-h-[390px]"
              >
                <Photo
                  src={featured.image}
                  alt={featured.title}
                  sizes="(max-width: 768px) 100vw, 50vw"
                />

                <span className="absolute left-4 top-4 rounded-control bg-white px-3 py-1.5 text-caption font-bold text-union">
                  Featured story
                </span>
              </Link>

              <div className="flex flex-col justify-center p-6 sm:p-9 lg:p-12">
                <span className="text-caption font-bold uppercase tracking-widest text-union">
                  {featured.category}
                </span>

                <h2 className="mt-4 text-section-title font-bold leading-tight tracking-[-0.04em]">
                  {featured.title}
                </h2>

                <p className="mt-4 text-body leading-7 text-muted">
                  {featured.excerpt}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-caption text-muted">
                  <span>{featured.date}</span>
                  <span>•</span>
                  <span>{featured.author}</span>
                </div>

                <Link
                  href={`/newsroom/${featured.slug}/`}
                  className={`${primary} mt-7 w-fit`}
                >
                  Read full story
                  <Icon name="arrow" size={17} />
                </Link>
              </div>
            </div>
          </article>
        )}

        <div className="grid items-start gap-8 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-caption font-bold uppercase tracking-widest text-union">
                  Latest updates
                </span>

                <h2 className="mt-1 text-section-title font-bold">
                  {home ? "Recent stories" : "From the union"}
                </h2>
              </div>

              {!home && (
                <label className="flex items-center gap-2 rounded-control border border-rule bg-white px-3 py-2.5">
                  <Icon name="search" size={18} />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search news..."
                    className="w-full bg-transparent text-body outline-none sm:w-48"
                  />
                </label>
              )}
            </div>

            {!home && (
              <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
                {newsCategories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`shrink-0 rounded-full border px-4 py-2 text-caption font-semibold transition-colors ${
                      activeCategory === category
                        ? "border-union bg-union text-white"
                        : "border-rule bg-white text-muted hover:border-union hover:text-union"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            )}

            {displayedArticles.length > 0 ? (
              <div className="grid gap-6 sm:grid-cols-2">
                {displayedArticles.map((article) => (
                  <article
                    key={article.slug}
                    data-reveal-card
                    className="group overflow-hidden rounded-card border border-rule bg-white shadow-card transition-all hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Link href={`/newsroom/${article.slug}/`} className="block">
                      <div className="relative aspect-[16/10] overflow-hidden bg-mist">
                        <Photo
                          src={article.image}
                          alt={article.title}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        />

                        <span className="absolute bottom-3 left-3 rounded-control bg-white px-3 py-1.5 text-caption font-semibold text-union">
                          {article.category}
                        </span>
                      </div>

                      <div className="p-5">
                        <p className="text-caption text-muted">
                          {article.date}
                        </p>

                        <h3 className="mt-3 text-card-title font-bold leading-snug tracking-[-0.025em] group-hover:text-union">
                          {article.title}
                        </h3>

                        <p className="mt-3 line-clamp-3 text-body leading-6 text-muted">
                          {article.excerpt}
                        </p>

                        <span className="mt-5 inline-flex items-center gap-2 text-label font-semibold text-union">
                          Read article
                          <Icon name="arrow" size={16} />
                        </span>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-card border border-rule bg-white px-6 py-14 text-center">
                <Icon
                  name="file-search"
                  size={30}
                  className="mx-auto text-muted"
                />

                <h3 className="mt-4 font-bold">No stories found</h3>

                <p className="mt-2 text-body text-muted">
                  Try another search term or category.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setActiveCategory("All");
                  }}
                  className="mt-4 text-label font-semibold text-union hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}

            {home && (
              <Link href="/newsroom/" className={`${outline} mt-8`}>
                Explore all news
                <Icon name="arrow" size={17} />
              </Link>
            )}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <div data-reveal-card className={panel}>
              <span className="text-caption font-bold uppercase tracking-widest text-union">
                Official communications
              </span>

              <h3 className="mt-2 text-card-title font-bold">
                Circulars &amp; notices
              </h3>

              <p className="mt-2 text-body leading-6 text-muted">
                Official announcements, circulars and communications from the
                union.
              </p>

              <div className="mt-5">
                <NoticeList items={notices} />
              </div>

              <Link
                href="/resources/"
                className={`${outline} mt-5 w-full justify-center`}
              >
                View all documents
                <Icon name="arrow" size={17} />
              </Link>
            </div>

            <div data-reveal-card className={`${panel} bg-forest! text-white`}>
              <span className="text-caption font-bold uppercase tracking-widest text-[#A9D9BA]">
                Stay informed
              </span>

              <h3 className="mt-3 text-card-title font-bold">
                Follow union developments
              </h3>

              <p className="mt-3 text-body leading-7 text-white/75">
                Keep up with official union news, statements and announcements.
              </p>

              <Link
                href="/contact/"
                className="mt-5 inline-flex items-center gap-2 rounded-control bg-white px-4 py-3 text-label font-semibold text-forest hover:bg-mist"
              >
                Contact the union
                <Icon name="arrow" size={17} />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
