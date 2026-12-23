import { eq } from "drizzle-orm";
import { db, isDatabaseConfigured } from "./index.ts";
import {
  articleCategories,
  articles,
  homepageSlides,
  leadershipProfiles,
  permissions,
  resources,
  rolePermissions,
  roles,
  sectorsTable,
  siteSettings,
} from "./schema.ts";
import {
  DEFAULT_SITE_SETTINGS,
  PERMISSION_DEFINITIONS,
  ROLE_DEFINITIONS,
} from "./constants.ts";
import {
  heroSlides,
  leadershipMembers,
  newsArticles,
  newsCategories,
  notices,
  sectors,
} from "../data/site.ts";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

declare global {
  var _nucfrlanmpeBootstrapPromise: Promise<void> | undefined;
}

/**
 * Idempotent database bootstrapper.
 * Seeds system roles, granular permissions, and mirrors the existing public
 * static records ONLY when their respective tables are empty.
 * Never creates hardcoded administrator credentials and never overwrites existing records.
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (!isDatabaseConfigured()) return;

  if (!global._nucfrlanmpeBootstrapPromise) {
    global._nucfrlanmpeBootstrapPromise = runSeed().catch((err) => {
      global._nucfrlanmpeBootstrapPromise = undefined;
      console.error("Database bootstrap failed:", err);
      throw err;
    });
  }

  return global._nucfrlanmpeBootstrapPromise;
}

async function runSeed(): Promise<void> {
  // 1. Permissions
  for (const perm of PERMISSION_DEFINITIONS) {
    await db
      .insert(permissions)
      .values({
        key: perm.key,
        module: perm.module,
        label: perm.label,
        description: perm.description,
      })
      .onConflictDoNothing({ target: permissions.key });
  }

  const allPermissions = await db.select().from(permissions);
  const permByKey = new Map(allPermissions.map((p) => [p.key, p.id]));

  // 2. Roles & Role-Permission matrix
  for (const roleDef of ROLE_DEFINITIONS) {
    await db
      .insert(roles)
      .values({
        slug: roleDef.slug,
        name: roleDef.name,
        description: roleDef.description,
        authorityLevel: roleDef.authorityLevel,
        isSystem: roleDef.isSystem,
      })
      .onConflictDoNothing({ target: roles.slug });

    const [roleRow] = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, roleDef.slug))
      .limit(1);

    if (!roleRow) continue;

    for (const permKey of roleDef.permissions) {
      const permissionId = permByKey.get(permKey);
      if (!permissionId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId: roleRow.id, permissionId })
        .onConflictDoNothing();
    }
  }

  // 3. Site settings (keys only; blank strings where not yet configured)
  for (const setting of DEFAULT_SITE_SETTINGS) {
    await db
      .insert(siteSettings)
      .values({
        key: setting.key,
        value: setting.value,
        groupName: setting.groupName,
        label: setting.label,
        description: setting.description,
      })
      .onConflictDoNothing({ target: siteSettings.key });
  }

  // 4. Article categories
  const categoryNames = newsCategories.filter((c) => c !== "All");
  for (let i = 0; i < categoryNames.length; i++) {
    const name = categoryNames[i];
    await db
      .insert(articleCategories)
      .values({
        name,
        slug: slugify(name),
        displayOrder: i,
      })
      .onConflictDoNothing({ target: articleCategories.slug });
  }

  // 5. Mirror existing static public content only if tables are empty
  const existingArticles = await db.select({ id: articles.id }).from(articles).limit(1);
  if (existingArticles.length === 0) {
    const allCats = await db.select().from(articleCategories);
    const catByName = new Map(allCats.map((c) => [c.name, c.id]));

    for (const art of newsArticles) {
      await db
        .insert(articles)
        .values({
          slug: art.slug,
          title: art.title,
          excerpt: art.excerpt,
          body: art.content.join("\n\n"),
          categoryId: catByName.get(art.category) ?? null,
          authorName: art.author,
          featuredImageUrl: art.image,
          isFeatured: art.featured,
          status: "published",
          publishedLabel: art.date,
          publishedAt: new Date(),
        })
        .onConflictDoNothing({ target: articles.slug });
    }
  }

  const existingLeadership = await db
    .select({ id: leadershipProfiles.id })
    .from(leadershipProfiles)
    .limit(1);
  if (existingLeadership.length === 0) {
    for (let i = 0; i < leadershipMembers.length; i++) {
      const m = leadershipMembers[i];
      await db.insert(leadershipProfiles).values({
        name: m.name,
        position: m.role,
        biography: m.biography,
        photoUrl: m.image,
        socialFacebook: m.social.facebook || null,
        socialX: m.social.x || null,
        socialLinkedIn: m.social.linkedin || null,
        displayOrder: i,
        status: "published",
        isActive: true,
      });
    }
  }

  const existingSectors = await db
    .select({ id: sectorsTable.id })
    .from(sectorsTable)
    .limit(1);
  if (existingSectors.length === 0) {
    for (let i = 0; i < sectors.length; i++) {
      const s = sectors[i];
      await db
        .insert(sectorsTable)
        .values({
          slug: s.slug,
          name: s.name,
          icon: s.icon,
          description: s.description,
          overview: s.overview,
          activitiesJson: JSON.stringify(s.activities),
          companiesJson: JSON.stringify(s.companies),
          displayOrder: i,
          status: "published",
          isActive: true,
        })
        .onConflictDoNothing({ target: sectorsTable.slug });
    }
  }

  const existingSlides = await db
    .select({ id: homepageSlides.id })
    .from(homepageSlides)
    .limit(1);
  if (existingSlides.length === 0) {
    for (let i = 0; i < heroSlides.length; i++) {
      const slide = heroSlides[i];
      await db
        .insert(homepageSlides)
        .values({
          slideKey: slide.id,
          kicker: slide.kicker,
          titleLinesJson: JSON.stringify(slide.titleLines),
          copy: slide.copy,
          ctaLabel: slide.cta,
          ctaHref: slide.href,
          photoUrl: slide.photo,
          mobilePhotoUrl: slide.mobile,
          position: slide.position,
          mobilePosition: slide.mobilePosition,
          altText: slide.alt,
          displayOrder: i,
          status: "published",
          isActive: true,
        })
        .onConflictDoNothing({ target: homepageSlides.slideKey });
    }
  }

  const existingResources = await db
    .select({ id: resources.id })
    .from(resources)
    .limit(1);
  if (existingResources.length === 0) {
    for (const notice of notices) {
      await db.insert(resources).values({
        title: notice.title,
        documentType: notice.type,
        category: notice.type,
        description: "",
        publishedLabel: notice.date,
        status: "published",
        publishedAt: new Date(),
      });
    }
  }
}
