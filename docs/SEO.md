# SEO runbook

Production: **https://hx4sh.vercel.app** (set in `content/site.ts`; `NEXT_PUBLIC_SITE_URL` overrides it).

## What is implemented

| Area | Where | Notes |
|---|---|---|
| Site-wide metadata | `app/layout.tsx` | Title template `%s \| Harsh Dutt`, description, canonical, Open Graph (`profile`), Twitter `summary_large_image`, robots, `metadataBase`, `lang="en"`, viewport, theme colours |
| Indexing guard | `lib/seo.ts` → `isIndexable` | Production (`VERCEL_ENV=production`) is `index, follow`. Vercel previews and `next dev` get `noindex, nofollow` |
| Case-study pages | `app/work/[slug]/page.tsx` | One page per case study, statically generated, with its own title, description, canonical, OG and JSON-LD. Unknown slugs return a real 404 (`dynamicParams = false`) |
| Sitemap | `app/sitemap.ts` → `/sitemap.xml` | Homepage, `/off-the-clock` and every case study, built from `content/work.ts`. `lastModified` comes from each item's `updated` field, never from the build time |
| robots.txt | `app/robots.ts` → `/robots.txt` | Allows everything and points to the sitemap. Indexing is controlled by meta robots, not `Disallow` |
| Structured data | `lib/seo.ts` | Homepage: `Person` + `WebSite` + `ProfilePage` in one `@graph`. Case studies: `TechArticle` (author → the same `Person` `@id`) + `BreadcrumbList`. Off the Clock: `WebPage` about the Person + `BreadcrumbList`. Only résumé-backed facts |
| Social images | `app/opengraph-image.tsx`, `app/twitter-image.tsx`, `app/work/[slug]/…` | 1200×630 PNGs rendered at build time with `next/og` in Newsreader and Instrument Sans (`og/fonts`). The homepage image includes the portrait |
| Icons | `app/icon.svg`, `app/apple-icon.png`, `app/manifest.ts` | SVG favicon, 180×180 touch icon, web manifest |
| Verification | `GOOGLE_SITE_VERIFICATION`, `BING_SITE_VERIFICATION` env vars | Rendered as `google-site-verification` / `msvalidate.01` meta tags only when set |
| Smoke test | `npm run seo:check [baseUrl]` | See below |

Content updates: when a case study changes, bump its `updated` date in `content/work.ts`. For homepage-only changes, bump `site.updated` in `content/site.ts`. The sitemap follows automatically.

## Host and redirect strategy

- The canonical host is `hx4sh.vercel.app`, HTTPS only. Vercel redirects HTTP to HTTPS automatically.
- `www` does not apply to a `*.vercel.app` subdomain. If you add a custom domain later, add both apex and `www` in Vercel, set one as primary (Vercel 308-redirects the other to it), then set `NEXT_PUBLIC_SITE_URL` to the primary and redeploy.
- Every page has a self-referencing canonical without query strings, and Next serves paths without trailing slashes.
- Vercel's per-deployment URLs (`engineering-portfolio-*.vercel.app`) are covered by Vercel Deployment Protection on preview builds. They also carry `noindex`, and their canonicals point at production.

## Google Search Console

A `*.vercel.app` address cannot be added as a **Domain property**, because that needs a DNS TXT record on `vercel.app`, which only Vercel controls. Use a **URL-prefix property** with the HTML-tag method. (With a custom domain later, add a Domain property via DNS TXT instead.)

1. Open https://search.google.com/search-console, choose **Add property → URL prefix**, and enter `https://hx4sh.vercel.app/`.
2. Choose **HTML tag**. Copy only the `content` value from `<meta name="google-site-verification" content="XXXX" />`.
3. In Vercel: **Project → Settings → Environment Variables**, add `GOOGLE_SITE_VERIFICATION = XXXX` for **Production**, then redeploy.
4. Confirm the tag is live: `curl -s https://hx4sh.vercel.app/ | grep google-site-verification`. Then click **Verify** in Search Console.
5. **Sitemaps** → submit `sitemap.xml`. Wait for status **Success** and "Discovered URLs: 6".
6. **URL Inspection** → `https://hx4sh.vercel.app/` → **Test live URL**. Check "URL is available to Google", the rendered HTML and screenshot, and that the canonical is detected. Then **Request indexing**.
7. Repeat the inspection for each case study:
   - `/work/vendor-credential-platform`
   - `/work/asynchronous-ingestion`
   - `/work/job-scheduling`
   - `/work/llm-assisted-operations`
   - `/off-the-clock`
8. After 1–2 weeks, check **Pages** (indexed and not-indexed reasons), **Core Web Vitals** (needs real Chrome traffic before it shows data), **Enhancements** (Breadcrumbs) and **Performance** (queries such as "harsh dutt").

Indexing is not instant or guaranteed. A new site usually takes days to a few weeks.

## Bing Webmaster Tools (optional)

The fastest route is https://www.bing.com/webmasters → **Import from Google Search Console**. To verify directly instead, choose the meta-tag option, set `BING_SITE_VERIFICATION` in Vercel (Production) to the `content` value of `msvalidate.01`, redeploy, verify, then submit `https://hx4sh.vercel.app/sitemap.xml`. Bing also feeds DuckDuckGo and Yahoo.

## Deployment checklist

Run after every production deploy:

```bash
npm run seo:check                    # checks https://hx4sh.vercel.app
npm run seo:check -- <preview-url> --expect-noindex   # a Vercel preview must be noindex
```

The script checks that:

- robots.txt and sitemap.xml return 200 and are well formed
- every sitemap URL returns 200
- each page has a self-referencing canonical, no unintended `noindex`, title and description lengths, exactly one `<h1>`, `lang`
- OG and Twitter images resolve to real images
- JSON-LD parses
- every `<img>` has alt, width and height
- unknown URLs return 404

Then by hand:

- Share the homepage and one case-study URL through https://www.linkedin.com/post-inspector/ (this also refreshes LinkedIn's cache) and a WhatsApp chat.
- Run https://search.google.com/test/rich-results and https://validator.schema.org/ on `/` and one `/work/…` URL.
- Run https://pagespeed.web.dev/ for `/` (mobile and desktop).

## Audit results (2026-11-29, local production build)

| Check | Result |
|---|---|
| Metadata on every public page | ✅ 6/6 pages: unique titles (47–61 chars) and descriptions (≤ 160 chars) |
| Canonical URLs | ✅ self-referencing on all 6 |
| Sitemap XML | ✅ 200, `application/xml`, sitemaps.org namespace, 6 unique absolute HTTPS URLs, valid `lastmod` |
| robots.txt | ✅ 200, no `Disallow`, sitemap line points to production |
| JSON-LD | ✅ parses on all pages (Person/WebSite/ProfilePage; TechArticle/BreadcrumbList). Google Rich Results Test is still to be run on the live URL |
| Open Graph and Twitter images | ✅ all 12 return `image/png` 1200×630 |
| Favicon and icons | ✅ `icon.svg`, `apple-icon.png` 180×180, manifest |
| Semantic HTML | ✅ one `<h1>` per page, h2 → h3 → h4 order, header/nav/main/section/article/footer, `lang="en"` |
| Image optimisation | ✅ AVIF/WebP via `next/image`, explicit dimensions, lazy below the fold, hero `fetchPriority="high"`, descriptive filenames, EXIF/GPS stripped |
| No accidental noindex | ✅ production indexable. Previews/dev noindex by design |
| 404 handling | ✅ `/work/<unknown>` → 404 |
| Lighthouse SEO / Accessibility | ✅ 100 / 100 (mobile and desktop, home and a case study) |
| Lighthouse Best Practices | 100 on the live HTTPS site (81–82 locally, only because localhost is HTTP) |
| Lighthouse Performance, desktop | 89–91 (local), LCP 1.8–2.0 s, CLS 0, TBT 0 ms |
| Lighthouse Performance, mobile | ⚠️ not measurable cleanly on this machine (see below) |
| PageSpeed Insights | ⏳ not run: the anonymous API quota was exhausted. Run pagespeed.web.dev after deploy |
| Search Console verification and sitemap submission | ⏳ not done: needs the verification token (owner action) |

**Why mobile numbers are pending.** Kaspersky on the test machine injects about 0.9 MB of script and CSS into every page, including HTTPS, and decompresses the HTML. Lighthouse's simulated mobile throttling multiplies that cost, so its simulated LCP (about 10 s) describes the antivirus, not the site. The observed LCP during the same runs was **611 ms** after the hero fix. Before the fix it was about 2.0 s, because the old clip-path reveal kept the portrait from being painted until the animation finished. Confirm with PageSpeed Insights after deploying.
