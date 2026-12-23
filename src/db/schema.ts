import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum("user_status", [
  "active",
  "suspended",
  "invited",
]);

export const contentStatusEnum = pgEnum("content_status", [
  "draft",
  "published",
  "scheduled",
  "archived",
]);

export const invitationStatusEnum = pgEnum("invitation_status", [
  "pending",
  "accepted",
  "revoked",
  "expired",
]);

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  authorityLevel: integer("authority_level").notNull().default(10),
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  module: text("module").notNull(),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    id: serial("id").primaryKey(),
    roleId: integer("role_id")
      .references(() => roles.id, { onDelete: "cascade" })
      .notNull(),
    permissionId: integer("permission_id")
      .references(() => permissions.id, { onDelete: "cascade" })
      .notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("role_permissions_role_perm_idx").on(
      table.roleId,
      table.permissionId,
    ),
  ],
);

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    uid: text("uid").unique(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash"),
    status: userStatusEnum("status").notNull().default("active"),
    lastLoginAt: timestamp("last_login_at"),
    suspendedAt: timestamp("suspended_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("users_status_idx").on(table.status)],
);

export const userRoles = pgTable(
  "user_roles",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    roleId: integer("role_id")
      .references(() => roles.id, { onDelete: "cascade" })
      .notNull(),
    assignedById: integer("assigned_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_roles_user_role_idx").on(table.userId, table.roleId),
  ],
);

export const userPermissions = pgTable(
  "user_permissions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    permissionId: integer("permission_id")
      .references(() => permissions.id, { onDelete: "cascade" })
      .notNull(),
    granted: boolean("granted").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("user_permissions_user_perm_idx").on(
      table.userId,
      table.permissionId,
    ),
  ],
);

export const sessions = pgTable(
  "sessions",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_idx").on(table.userId),
    index("sessions_expires_idx").on(table.expiresAt),
  ],
);

export const invitations = pgTable(
  "invitations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    roleId: integer("role_id")
      .references(() => roles.id, { onDelete: "restrict" })
      .notNull(),
    permissionKeysJson: text("permission_keys_json").notNull().default("[]"),
    tokenHash: text("token_hash").notNull().unique(),
    status: invitationStatusEnum("status").notNull().default("pending"),
    expiresAt: timestamp("expires_at").notNull(),
    invitedById: integer("invited_by_id")
      .references(() => users.id, { onDelete: "set null" }),
    acceptedById: integer("accepted_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    acceptedAt: timestamp("accepted_at"),
    revokedAt: timestamp("revoked_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("invitations_email_idx").on(table.email),
    index("invitations_status_idx").on(table.status),
  ],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("password_reset_user_idx").on(table.userId)],
);

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: serial("id").primaryKey(),
    attemptKey: text("attempt_key").notNull(),
    success: boolean("success").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("login_attempts_key_created_idx").on(
      table.attemptKey,
      table.createdAt,
    ),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    altText: text("alt_text").notNull().default(""),
    url: text("url").notNull(),
    publicId: text("public_id"),
    resourceType: text("resource_type").notNull().default("image"),
    format: text("format"),
    mimeType: text("mime_type"),
    bytes: integer("bytes"),
    width: integer("width"),
    height: integer("height"),
    folder: text("folder").notNull().default("nucfrlanmpe"),
    uploadedById: integer("uploaded_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("media_assets_type_idx").on(table.resourceType)],
);

export const articleCategories = pgTable("article_categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    excerpt: text("excerpt").notNull(),
    body: text("body").notNull(),
    categoryId: integer("category_id").references(() => articleCategories.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name").notNull(),
    featuredImageUrl: text("featured_image_url").notNull().default("/union-news.webp"),
    featuredImageAssetId: integer("featured_image_asset_id").references(
      () => mediaAssets.id,
      { onDelete: "set null" },
    ),
    isFeatured: boolean("is_featured").notNull().default(false),
    status: contentStatusEnum("status").notNull().default("draft"),
    publishedLabel: text("published_label"),
    publishedAt: timestamp("published_at"),
    scheduledFor: timestamp("scheduled_for"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("articles_status_idx").on(table.status),
    index("articles_category_idx").on(table.categoryId),
    index("articles_published_idx").on(table.publishedAt),
  ],
);

export const leadershipProfiles = pgTable(
  "leadership_profiles",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    position: text("position").notNull(),
    department: text("department"),
    biography: text("biography").notNull(),
    photoUrl: text("photo_url").notNull(),
    photoAssetId: integer("photo_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    socialFacebook: text("social_facebook"),
    socialX: text("social_x"),
    socialLinkedIn: text("social_linkedin"),
    displayOrder: integer("display_order").notNull().default(0),
    status: contentStatusEnum("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("leadership_status_order_idx").on(table.status, table.displayOrder),
  ],
);

export const sectorsTable = pgTable(
  "sectors",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    icon: text("icon").notNull().default("layers"),
    description: text("description").notNull(),
    overview: text("overview").notNull(),
    activitiesJson: text("activities_json").notNull().default("[]"),
    companiesJson: text("companies_json").notNull().default("[]"),
    imageUrl: text("image_url"),
    displayOrder: integer("display_order").notNull().default(0),
    status: contentStatusEnum("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("sectors_status_order_idx").on(table.status, table.displayOrder),
  ],
);

export const branches = pgTable(
  "branches",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    state: text("state").notNull(),
    town: text("town").notNull().default(""),
    sectorSlug: text("sector_slug"),
    address: text("address").notNull().default(""),
    phone: text("phone"),
    email: text("email"),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    status: contentStatusEnum("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("branches_state_status_idx").on(table.state, table.status),
  ],
);

export const resources = pgTable(
  "resources",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    documentType: text("document_type").notNull(),
    category: text("category").notNull().default("General"),
    description: text("description").notNull().default(""),
    fileUrl: text("file_url"),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    fileSizeBytes: integer("file_size_bytes"),
    mediaAssetId: integer("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    publishedLabel: text("published_label"),
    status: contentStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at"),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("resources_type_status_idx").on(table.documentType, table.status)],
);

export const galleryItems = pgTable(
  "gallery_items",
  {
    id: serial("id").primaryKey(),
    title: text("title").notNull(),
    caption: text("caption").notNull().default(""),
    category: text("category").notNull().default("General"),
    imageUrl: text("image_url").notNull(),
    mediaAssetId: integer("media_asset_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    displayOrder: integer("display_order").notNull().default(0),
    status: contentStatusEnum("status").notNull().default("draft"),
    publishedAt: timestamp("published_at"),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("gallery_status_order_idx").on(table.status, table.displayOrder),
  ],
);

export const homepageSlides = pgTable(
  "homepage_slides",
  {
    id: serial("id").primaryKey(),
    slideKey: text("slide_key").notNull().unique(),
    kicker: text("kicker").notNull(),
    titleLinesJson: text("title_lines_json").notNull(),
    copy: text("copy").notNull(),
    ctaLabel: text("cta_label").notNull(),
    ctaHref: text("cta_href").notNull(),
    photoUrl: text("photo_url").notNull(),
    mobilePhotoUrl: text("mobile_photo_url").notNull(),
    position: text("position").notNull().default("center 30%"),
    mobilePosition: text("mobile_position").notNull().default("center 20%"),
    altText: text("alt_text").notNull(),
    displayOrder: integer("display_order").notNull().default(0),
    status: contentStatusEnum("status").notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    updatedById: integer("updated_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    publishedById: integer("published_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    archivedById: integer("archived_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    deletedAt: timestamp("deleted_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("homepage_slides_status_order_idx").on(
      table.status,
      table.displayOrder,
    ),
  ],
);

export const siteSettings = pgTable("site_settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull().default(""),
  groupName: text("group_name").notNull().default("general"),
  label: text("label").notNull(),
  description: text("description").notNull().default(""),
  updatedById: integer("updated_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: serial("id").primaryKey(),
    entityType: text("entity_type").notNull(),
    entityId: integer("entity_id").notNull(),
    snapshotJson: text("snapshot_json").notNull(),
    note: text("note").notNull().default(""),
    createdById: integer("created_by_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("content_revisions_entity_idx").on(table.entityType, table.entityId),
  ],
);

export const activityLogs = pgTable(
  "activity_logs",
  {
    id: serial("id").primaryKey(),
    actorUserId: integer("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    summary: text("summary").notNull(),
    metadataJson: text("metadata_json").notNull().default("{}"),
    ipAddress: text("ip_address"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("activity_logs_created_idx").on(table.createdAt),
    index("activity_logs_entity_idx").on(table.entityType, table.entityId),
    index("activity_logs_actor_idx").on(table.actorUserId),
  ],
);
