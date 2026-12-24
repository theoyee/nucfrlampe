import { and, asc, desc, eq, isNull, lte, or } from "drizzle-orm";
import {
  actions,
  affiliations,
  aimsAndObjectives,
  heroSlides,
  leadershipMembers,
  nav,
  newsArticles,
  newsCategories,
  notices,
  publicRoutePaths,
  searchIndex,
  sectors,
  unionStats,
} from "@/data/site";
import { db, isDatabaseConfigured } from "@/db";
// import { ensureDatabaseSeeded } from "@/db/bootstrap";
import {
  articleCategories,
  articles as articlesTable,
  branches as branchesTable,
  homepageSlides as slidesTable,
  leadershipProfiles as leadershipTable,
  resources as resourcesTable,
  sectorsTable,
  siteSettings as siteSettingsTable,
} from "@/db/schema";
import { safeJsonParse } from "@/lib/admin-api";
import type {
  Affiliation,
  AimObjective,
  HeroSlide,
  LeadershipMember,
  NavItem,
  NewsArticle,
  NewsCategory,
  NoticeItem,
  QuickAction,
  SearchEntry,
  Sector,
  SectorCompany,
  UnionStat,
} from "@/types/site";

export interface PublicBranch {
  id: number;
  name: string;
  state: string;
  town: string;
  sectorSlug: string | null;
  address: string;
  phone: string | null;
  email: string | null;
  description: string;
}

const VALID_NEWS_CATEGORIES = new Set<Exclude<NewsCategory, "All">>([
  "Union News",
  "Press Releases",
  "Industrial Relations",
  "Events",
  "Announcements",
]);

function normalizeCategory(
  raw: string | null | undefined,
): Exclude<NewsCategory, "All"> {
  if (raw && VALID_NEWS_CATEGORIES.has(raw as Exclude<NewsCategory, "All">)) {
    return raw as Exclude<NewsCategory, "All">;
  }
  return "Union News";
}

function splitParagraphs(body: string): string[] {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);
}

function formatPublicDate(
  publishedLabel: string | null,
  publishedAt: Date | null,
  fallback = "Official update",
): string {
  if (publishedLabel && publishedLabel.trim()) return publishedLabel.trim();
  if (publishedAt) {
    return publishedAt.toLocaleDateString("en-NG", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }
  return fallback;
}

/**
 * Content repository layer.
 * Reads published, non-deleted content from PostgreSQL via Drizzle ORM when
 * configured, and falls back cleanly to static src/data/site.ts so the public
 * website remains resilient and preserves its exact visual identity.
 */

export async function getNavigation(): Promise<NavItem[]> {
  return nav;
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  if (!isDatabaseConfigured()) return heroSlides;
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(slidesTable)
      .where(
        and(
          isNull(slidesTable.deletedAt),
          eq(slidesTable.status, "published"),
          eq(slidesTable.isActive, true),
        ),
      )
      .orderBy(asc(slidesTable.displayOrder), asc(slidesTable.id));

    if (rows.length === 0) return heroSlides;
    return rows.map((row) => ({
      id: row.slideKey,
      kicker: row.kicker,
      titleLines: safeJsonParse<string[]>(row.titleLinesJson, []),
      copy: row.copy,
      href: row.ctaHref,
      cta: row.ctaLabel,
      photo: row.photoUrl,
      mobile: row.mobilePhotoUrl,
      position: row.position,
      mobilePosition: row.mobilePosition,
      alt: row.altText,
    }));
  } catch (err) {
    console.error("Falling back to static hero slides:", err);
    return heroSlides;
  }
}

export async function getQuickActions(): Promise<QuickAction[]> {
  return actions;
}

export async function getUnionStats(): Promise<UnionStat[]> {
  return unionStats;
}

export async function getAimsAndObjectives(): Promise<AimObjective[]> {
  return aimsAndObjectives;
}

export async function getSectors(): Promise<Sector[]> {
  if (!isDatabaseConfigured()) return sectors;
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(sectorsTable)
      .where(
        and(
          isNull(sectorsTable.deletedAt),
          eq(sectorsTable.status, "published"),
          eq(sectorsTable.isActive, true),
        ),
      )
      .orderBy(asc(sectorsTable.displayOrder), asc(sectorsTable.id));

    if (rows.length === 0) return sectors;
    return rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      icon: (["flask", "shoe", "rubber", "leather", "layers"].includes(row.icon)
        ? row.icon
        : "layers") as Sector["icon"],
      description: row.description,
      overview: row.overview,
      activities: safeJsonParse<string[]>(row.activitiesJson, []),
      companies: safeJsonParse<SectorCompany[]>(row.companiesJson, []),
    }));
  } catch (err) {
    console.error("Falling back to static sectors:", err);
    return sectors;
  }
}

export async function getSectorBySlug(slug: string): Promise<Sector | null> {
  if (!isDatabaseConfigured()) {
    return sectors.find((item) => item.slug === slug) ?? null;
  }
  try {
    //await ensureDatabaseSeeded();
    const [row] = await db
      .select()
      .from(sectorsTable)
      .where(
        and(
          eq(sectorsTable.slug, slug),
          isNull(sectorsTable.deletedAt),
          eq(sectorsTable.status, "published"),
          eq(sectorsTable.isActive, true),
        ),
      )
      .limit(1);

    if (!row) {
      return null;
    }
    return {
      slug: row.slug,
      name: row.name,
      icon: (["flask", "shoe", "rubber", "leather", "layers"].includes(row.icon)
        ? row.icon
        : "layers") as Sector["icon"],
      description: row.description,
      overview: row.overview,
      activities: safeJsonParse<string[]>(row.activitiesJson, []),
      companies: safeJsonParse<SectorCompany[]>(row.companiesJson, []),
    };
  } catch (err) {
    console.error("Falling back to static sector lookup:", err);
    return sectors.find((item) => item.slug === slug) ?? null;
  }
}

export async function getLeadership(): Promise<LeadershipMember[]> {
  if (!isDatabaseConfigured()) return leadershipMembers;
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(leadershipTable)
      .where(
        and(
          isNull(leadershipTable.deletedAt),
          eq(leadershipTable.status, "published"),
          eq(leadershipTable.isActive, true),
        ),
      )
      .orderBy(asc(leadershipTable.displayOrder), asc(leadershipTable.id));

    if (rows.length === 0) return leadershipMembers;
    return rows.map((row) => ({
      id: String(row.id),
      role: row.position,
      name: row.name,
      image: row.photoUrl,
      biography: row.biography,
      social: {
        facebook: row.socialFacebook || undefined,
        x: row.socialX || undefined,
        linkedin: row.socialLinkedIn || undefined,
      },
    }));
  } catch (err) {
    console.error("Falling back to static leadership:", err);
    return leadershipMembers;
  }
}

export async function getAffiliations(): Promise<Affiliation[]> {
  return affiliations;
}

export async function getNotices(): Promise<NoticeItem[]> {
  if (!isDatabaseConfigured()) return notices;
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select()
      .from(resourcesTable)
      .where(
        and(
          isNull(resourcesTable.deletedAt),
          eq(resourcesTable.status, "published"),
        ),
      )
      .orderBy(desc(resourcesTable.publishedAt), desc(resourcesTable.id));

    if (rows.length === 0) return notices;
    return rows.map((row) => ({
      type: row.documentType,
      title: row.title,
      date: formatPublicDate(row.publishedLabel, row.publishedAt, "Pending"),
    }));
  } catch (err) {
    console.error("Falling back to static notices:", err);
    return notices;
  }
}

export async function getPublishedBranches(): Promise<PublicBranch[]> {
  if (!isDatabaseConfigured()) return [];
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select({
        id: branchesTable.id,
        name: branchesTable.name,
        state: branchesTable.state,
        town: branchesTable.town,
        sectorSlug: branchesTable.sectorSlug,
        address: branchesTable.address,
        phone: branchesTable.phone,
        email: branchesTable.email,
        description: branchesTable.description,
      })
      .from(branchesTable)
      .where(
        and(
          isNull(branchesTable.deletedAt),
          eq(branchesTable.status, "published"),
          eq(branchesTable.isActive, true),
        ),
      )
      .orderBy(asc(branchesTable.state), asc(branchesTable.name));
    return rows;
  } catch (err) {
    console.error("Failed to load published branches:", err);
    return [];
  }
}

export async function getNewsCategories(): Promise<NewsCategory[]> {
  return newsCategories;
}

export async function getNewsArticles(): Promise<NewsArticle[]> {
  if (!isDatabaseConfigured()) return newsArticles;
  try {
    //await ensureDatabaseSeeded();
    const now = new Date();
    const rows = await db
      .select({
        slug: articlesTable.slug,
        title: articlesTable.title,
        excerpt: articlesTable.excerpt,
        body: articlesTable.body,
        authorName: articlesTable.authorName,
        featuredImageUrl: articlesTable.featuredImageUrl,
        isFeatured: articlesTable.isFeatured,
        publishedLabel: articlesTable.publishedLabel,
        publishedAt: articlesTable.publishedAt,
        categoryName: articleCategories.name,
      })
      .from(articlesTable)
      .leftJoin(
        articleCategories,
        eq(articleCategories.id, articlesTable.categoryId),
      )
      .where(
        and(
          isNull(articlesTable.deletedAt),
          or(
            eq(articlesTable.status, "published"),
            and(
              eq(articlesTable.status, "scheduled"),
              lte(articlesTable.scheduledFor, now),
            ),
          ),
        ),
      )
      .orderBy(desc(articlesTable.publishedAt), desc(articlesTable.id));

    return rows.map((row) => ({
      slug: row.slug,
      category: normalizeCategory(row.categoryName),
      title: row.title,
      excerpt: row.excerpt,
      date: formatPublicDate(
        row.publishedLabel,
        row.publishedAt,
        "Pending date",
      ),
      author: row.authorName,
      image: row.featuredImageUrl || "/union-news.webp",
      featured: row.isFeatured,
      content: splitParagraphs(row.body),
    }));
  } catch (err) {
    console.error("Falling back to static newsroom articles:", err);
    return newsArticles;
  }
}

export async function getNewsArticleBySlug(
  slug: string,
  options?: { allowDraftPreview?: boolean },
): Promise<(NewsArticle & { status?: string }) | null> {
  if (!isDatabaseConfigured()) {
    return newsArticles.find((article) => article.slug === slug) ?? null;
  }
  try {
    //await ensureDatabaseSeeded();
    const now = new Date();
    const visibilityFilter = options?.allowDraftPreview
      ? isNull(articlesTable.deletedAt)
      : and(
          isNull(articlesTable.deletedAt),
          or(
            eq(articlesTable.status, "published"),
            and(
              eq(articlesTable.status, "scheduled"),
              lte(articlesTable.scheduledFor, now),
            ),
          ),
        );

    const [row] = await db
      .select({
        slug: articlesTable.slug,
        title: articlesTable.title,
        excerpt: articlesTable.excerpt,
        body: articlesTable.body,
        authorName: articlesTable.authorName,
        featuredImageUrl: articlesTable.featuredImageUrl,
        isFeatured: articlesTable.isFeatured,
        publishedLabel: articlesTable.publishedLabel,
        publishedAt: articlesTable.publishedAt,
        status: articlesTable.status,
        categoryName: articleCategories.name,
      })
      .from(articlesTable)
      .leftJoin(
        articleCategories,
        eq(articleCategories.id, articlesTable.categoryId),
      )
      .where(and(eq(articlesTable.slug, slug), visibilityFilter))
      .limit(1);

    if (!row) return null;
    return {
      slug: row.slug,
      category: normalizeCategory(row.categoryName),
      title: row.title,
      excerpt: row.excerpt,
      date: formatPublicDate(
        row.publishedLabel,
        row.publishedAt,
        "Pending date",
      ),
      author: row.authorName,
      image: row.featuredImageUrl || "/union-news.webp",
      featured: row.isFeatured,
      content: splitParagraphs(row.body),
      status: row.status,
    };
  } catch (err) {
    console.error("Falling back to static article lookup:", err);
    return newsArticles.find((article) => article.slug === slug) ?? null;
  }
}

export async function getSiteSettingsMap(): Promise<Record<string, string>> {
  if (!isDatabaseConfigured()) return {};
  try {
    //await ensureDatabaseSeeded();
    const rows = await db
      .select({ key: siteSettingsTable.key, value: siteSettingsTable.value })
      .from(siteSettingsTable);
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch (err) {
    console.error("Falling back to default site settings:", err);
    return {};
  }
}

export async function getSearchIndex(): Promise<SearchEntry[]> {
  return searchIndex;
}

export async function getPublicRoutePaths(): Promise<string[]> {
  return publicRoutePaths;
}
