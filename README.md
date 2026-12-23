# NUCFRLANMPE Website

Official website for the **National Union of Chemical, Footwear, Rubber, Leather and Non-Metallic Products Employees (NUCFRLANMPE)** — *Peace and Labour Justice*.

Migrated from React + Vite to **Next.js App Router**, **React 19**, **TypeScript**, and **Tailwind CSS v4**.

## Project Structure

```text
scripts/
  dev.mjs                  # Cross-platform Next.js dev launcher (supports --port/-p & --host/-H)
src/
  app/
    (website)/             # Public routes using App Router route group
      page.tsx             # /
      about/page.tsx       # /about/
      leadership/page.tsx  # /leadership/
      sectors/
        page.tsx           # /sectors/
        [slug]/page.tsx    # /sectors/[slug]/
      newsroom/
        page.tsx           # /newsroom/
        featured/page.tsx  # /newsroom/featured/
        [slug]/page.tsx    # /newsroom/[slug]/
      branches/page.tsx
      resources/page.tsx
      member-services/page.tsx
      member-login/page.tsx
      verify/page.tsx
      report/page.tsx
      contact/page.tsx
      privacy/page.tsx
      accessibility/page.tsx
    api/health/route.ts    # Health check endpoint
    globals.css            # Tailwind v4 + custom design tokens
    layout.tsx             # Root layout (next/font, metadata, JSON-LD)
    loading.tsx
    error.tsx
    not-found.tsx
    sitemap.ts
    robots.ts
  components/
    layout/                # Header, Footer, ScrollReveal, PageIntro, Reading, SectionHeading
    navigation/            # Brand, SearchDialog
    sections/              # Hero, Actions, Stats, SectorGrid, LeadershipSection, NewsroomSection, Affiliations, NoticeList
    forms/                 # BranchFinder, MemberForm, ResourcesFilter
    ui/                    # Icon, Photo
  data/site.ts             # Typed static content (single source of truth)
  lib/                     # styles, seo, utils
  services/content.ts      # Async content repository layer (ready for PostgreSQL/CMS integration)
  types/site.ts            # Shared TypeScript interfaces
```

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production Build & Verification

```bash
npm run typecheck
npm run build
npm run start
```

## Environment Variables

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SITE_URL` — Canonical site URL for metadata, Open Graph, `sitemap.xml`, and `robots.txt` (optional on Vercel; auto-detected from `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`).
- `DATABASE_URL` — Reserved for future PostgreSQL integration (not yet connected).

## Deploying to Vercel

1. Push the repository to GitHub.
2. Import the project in Vercel.
3. Keep the default Next.js framework preset (`npm run build`).
4. Optionally set `NEXT_PUBLIC_SITE_URL` to your custom domain.
5. Deploy.
# nucfrlampe
