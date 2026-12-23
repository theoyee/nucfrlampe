import { z } from "zod";

export const contentStatusSchema = z.enum([
  "draft",
  "published",
  "scheduled",
  "archived",
]);

export function isSafeUrlOrPath(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine(isSafeUrlOrPath, "URL must be a relative path or http(s) URL");

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(140)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain only lowercase letters, numbers, and hyphens",
  );

export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(128, "Password must be at most 128 characters");

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export const setupAdminSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(254),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20).max(200),
  password: passwordSchema,
});

export const inviteUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  roleId: z.number().int().positive(),
  permissionKeys: z.array(z.string().trim().max(80)).optional().default([]),
  expiresInHours: z.number().int().min(1).max(168).optional().default(48),
});

export const acceptInviteSchema = z.object({
  token: z.string().trim().min(20).max(200),
  name: z.string().trim().min(2).max(120).optional(),
  password: passwordSchema,
});

export const articleSchema = z.object({
  title: z.string().trim().min(3).max(220),
  slug: slugSchema,
  excerpt: z.string().trim().min(3).max(600),
  body: z.string().trim().min(3).max(100000),
  categoryId: z.number().int().positive().nullable().optional(),
  authorName: z.string().trim().min(2).max(120),
  featuredImageUrl: safeUrlSchema.default("/union-news.webp"),
  featuredImageAssetId: z.number().int().positive().nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  status: contentStatusSchema.optional().default("draft"),
  publishedLabel: z.string().trim().max(120).nullable().optional(),
  scheduledFor: z.string().datetime().nullable().optional(),
  seoTitle: z.string().trim().max(120).nullable().optional(),
  seoDescription: z.string().trim().max(320).nullable().optional(),
});

export const leadershipSchema = z.object({
  name: z.string().trim().min(2).max(140),
  position: z.string().trim().min(2).max(140),
  department: z.string().trim().max(140).nullable().optional(),
  biography: z.string().trim().min(3).max(5000),
  photoUrl: safeUrlSchema.refine((v) => v.length > 0, "Photo URL is required"),
  photoAssetId: z.number().int().positive().nullable().optional(),
  socialFacebook: safeUrlSchema.nullable().optional(),
  socialX: safeUrlSchema.nullable().optional(),
  socialLinkedIn: safeUrlSchema.nullable().optional(),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
  status: contentStatusSchema.optional().default("draft"),
  isActive: z.boolean().optional().default(true),
});

export const sectorCompanySchema = z.object({
  name: z.string().trim().min(1).max(200),
  location: z.string().trim().min(1).max(200),
  products: z.string().trim().min(1).max(400),
  website: safeUrlSchema.optional(),
});

export const sectorSchema = z.object({
  name: z.string().trim().min(2).max(140),
  slug: slugSchema,
  icon: z.enum(["flask", "shoe", "rubber", "leather", "layers"]).default("layers"),
  description: z.string().trim().min(3).max(500),
  overview: z.string().trim().min(3).max(5000),
  activities: z.array(z.string().trim().min(1).max(300)).default([]),
  companies: z.array(sectorCompanySchema).default([]),
  imageUrl: safeUrlSchema.nullable().optional(),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
  status: contentStatusSchema.optional().default("draft"),
  isActive: z.boolean().optional().default(true),
});

export const branchSchema = z.object({
  name: z.string().trim().min(2).max(160),
  state: z.string().trim().min(2).max(100),
  town: z.string().trim().max(100).optional().default(""),
  sectorSlug: z.string().trim().max(100).nullable().optional(),
  address: z.string().trim().max(500).optional().default(""),
  phone: z.string().trim().max(80).nullable().optional(),
  email: z.string().trim().email().max(254).or(z.literal("")).nullable().optional(),
  description: z.string().trim().max(2000).optional().default(""),
  imageUrl: safeUrlSchema.nullable().optional(),
  status: contentStatusSchema.optional().default("draft"),
  isActive: z.boolean().optional().default(true),
});

export const resourceSchema = z.object({
  title: z.string().trim().min(2).max(220),
  documentType: z.string().trim().min(2).max(80),
  category: z.string().trim().max(80).optional().default("General"),
  description: z.string().trim().max(2000).optional().default(""),
  fileUrl: safeUrlSchema.nullable().optional(),
  fileName: z.string().trim().max(240).nullable().optional(),
  mimeType: z.string().trim().max(120).nullable().optional(),
  fileSizeBytes: z.number().int().min(0).nullable().optional(),
  mediaAssetId: z.number().int().positive().nullable().optional(),
  publishedLabel: z.string().trim().max(120).nullable().optional(),
  status: contentStatusSchema.optional().default("draft"),
});

export const gallerySchema = z.object({
  title: z.string().trim().min(2).max(200),
  caption: z.string().trim().max(1000).optional().default(""),
  category: z.string().trim().max(80).optional().default("General"),
  imageUrl: safeUrlSchema.refine((v) => v.length > 0, "Image URL is required"),
  mediaAssetId: z.number().int().positive().nullable().optional(),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
  status: contentStatusSchema.optional().default("draft"),
});

export const slideSchema = z.object({
  slideKey: slugSchema,
  kicker: z.string().trim().min(2).max(120),
  titleLines: z.array(z.string().trim().min(1).max(80)).min(1).max(3),
  copy: z.string().trim().min(3).max(400),
  ctaLabel: z.string().trim().min(1).max(80),
  ctaHref: safeUrlSchema.refine((v) => v.length > 0, "CTA link is required"),
  photoUrl: safeUrlSchema.refine((v) => v.length > 0, "Photo URL is required"),
  mobilePhotoUrl: safeUrlSchema.refine((v) => v.length > 0, "Mobile photo URL is required"),
  position: z.string().trim().max(60).optional().default("center 30%"),
  mobilePosition: z.string().trim().max(60).optional().default("center 20%"),
  altText: z.string().trim().min(2).max(240),
  displayOrder: z.number().int().min(0).max(9999).optional().default(0),
  status: contentStatusSchema.optional().default("draft"),
  isActive: z.boolean().optional().default(true),
});

export const siteSettingsUpdateSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string().trim().min(1).max(100),
      value: z.string().trim().max(1000),
    }),
  ),
});

export const roleUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(400).optional(),
  permissionKeys: z.array(z.string().trim().max(80)),
});

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: slugSchema,
  description: z.string().trim().max(400).optional().default(""),
  authorityLevel: z.number().int().min(1).max(90),
  permissionKeys: z.array(z.string().trim().max(80)).default([]),
});

export const updateUserAccessSchema = z.object({
  status: z.enum(["active", "suspended"]).optional(),
  roleIds: z.array(z.number().int().positive()).optional(),
  permissionOverrides: z
    .array(
      z.object({
        permissionKey: z.string().trim().max(80),
        granted: z.boolean(),
      }),
    )
    .optional(),
});
