# Harsh Dutt: portfolio ("After Close")

An editorial portfolio built with Next.js 16, React 19, TypeScript and CSS Modules. GSAP is the only animation dependency.

## Concept

Day and night. The editorial sections (experience, work, about) sit on the page tone. The "night" chapters (On Call, Contact) are always a step darker and cover the work that happens when nobody is watching. When a night section reaches the middle of the viewport, the page background shifts tone (`components/MotionController.tsx`).

## Themes

The site follows the visitor's OS light/dark preference, and the nav toggle overrides it (saved in `localStorage`; choosing the OS value again hands control back to the OS). The theme is applied before first paint, so nothing flashes.

- Light: bone pages, charcoal night chapters
- Dark: charcoal pages, deeper espresso night chapters

## Editing content

All copy lives in `content/`:

- `site.ts`: identity, links, navigation and availability line
- `work.ts`: case studies, including the diagram nodes and edges
- `profile.ts`: experience ledger, reliability chapter, About and Off the Clock
- `photos.ts`: Off the Clock photographs. Add a `place` to any plate to show where it was taken

**Draft markers.** Text wrapped in `{{double braces}}` has not been confirmed yet. It renders with a dotted rust underline wherever it appears. Each case study's `pending` list shows as a "Draft notes" box in development only. Clear all of these before launch:

```bash
grep -rn "{{" content/
```

Working notes and questionnaires live in `brief/`, which is git-ignored because they mention internal names.

## Pages and SEO

- `/`: the editorial homepage. Each case study appears as a summary that links to its own page.
- `/work/<slug>`: one full case-study page per entry in `content/work.ts`, statically generated.
- `sitemap.xml`, `robots.txt`, structured data, social images and icons are generated from the same content.

See [`docs/SEO.md`](docs/SEO.md) for the implementation, the Search Console and Bing setup, and the deployment checklist. Run `npm run seo:check` after every production deploy.

## Design tokens

Colours, the type scale, spacing and motion timings are CSS custom properties at the top of `app/globals.css`. The night tone swaps the same variables, so components never hard-code a colour.

Fonts: Newsreader (display), Instrument Sans (body) and JetBrains Mono (diagram labels only), loaded through `next/font`.

## Motion

- Reveals use CSS transitions triggered by a single IntersectionObserver.
- GSAP ScrollTrigger is used only to draw the architecture diagrams as you scroll. It is loaded lazily and never pins or takes over scrolling.
- `prefers-reduced-motion` and the **Pause motion** button in the nav both turn motion off. The choice is saved in `localStorage`, and with motion off everything renders in its final state.
- The intro sequence plays once per session.

## Development

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Production is https://hx4sh.vercel.app (the default in `content/site.ts`). The previous VS Code-style portfolio now lives at https://hx4sh-vs.vercel.app and is linked from Contact. Set `NEXT_PUBLIC_SITE_URL` only to override the canonical URL, for example on a preview deployment.

## Assets

- `public/images/harsh-portrait.jpg`: hero portrait (crop of the original photo)
- `public/images/minar-night.jpg`: On Call plate (crop of the same photo)
- `public/og.jpg`: 1200×630 social preview
- `public/resume.pdf`: the latest résumé
- `public/images/otc/`: Off the Clock photos, resized, with all metadata (including GPS) stripped
- `assets/` (git-ignored): original source photos
