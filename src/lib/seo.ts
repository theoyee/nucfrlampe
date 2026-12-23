import type { Metadata } from "next";

export const SITE_NAME = "NUCFRLANMPE";
export const SITE_FULL_NAME =
  "National Union of Chemical, Footwear, Rubber, Leather and Non-Metallic Products Employees";
export const SITE_MOTTO = "Peace and Labour Justice";
export const DEFAULT_DESCRIPTION =
  "National Union of Chemical, Footwear, Rubber, Leather and Non-Metallic Products Employees — representing Nigerian workers for peace and labour justice.";
export const DEFAULT_OG_IMAGE = "/union-hero.jpg";

function normalizeValidHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.origin + (parsed.pathname === "/" ? "" : parsed.pathname.replace(/\/+$/, ""));
    }
    return null;
  } catch {
    return null;
  }
}

export function getSiteUrl(): string {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
  ];
  for (const candidate of candidates) {
    const valid = normalizeValidHttpUrl(candidate);
    if (valid) return valid;
  }
  return "http://localhost:3000";
}

export function buildMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path = "/",
  image = DEFAULT_OG_IMAGE,
  noIndex = false,
}: {
  title: string;
  description?: string;
  path?: string;
  image?: string;
  noIndex?: boolean;
}): Metadata {
  const normalizedPath =
    path === "/" ? "/" : path.endsWith("/") ? path : `${path}/`;
  const fullTitle =
    title === SITE_NAME
      ? `${SITE_NAME} — ${SITE_MOTTO}`
      : `${title} | ${SITE_NAME}`;

  return {
    title: fullTitle,
    description,
    alternates: {
      canonical: normalizedPath,
    },
    openGraph: {
      type: "website",
      locale: "en_NG",
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: normalizedPath,
      images: [
        {
          url: image,
          alt: `${SITE_NAME} — ${SITE_MOTTO}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
