# Harsh Dutt: portfolio ("After Close")

An editorial portfolio built with Next.js 16, React 19, TypeScript and CSS Modules. GSAP is the only runtime dependency beyond React, and it is loaded lazily.

## Concept

Day and night. The editorial chapters (Experience, Work, About) sit on the page tone. The "night" chapters (On Call, Contact) are always a step darker and cover the work that happens when nobody is watching. When a night chapter reaches the middle of the viewport, the page background shifts tone (`components/MotionController.tsx`).

## Themes

Five themes share one set of components and content; each is a set of CSS tokens plus its own art direction.

| Theme | Id | Art direction |
|---|---|---|
| Gallery | `light` | `app/gallery.css`: the monograph edition |
| Dark | `dark` | tokens only (`app/globals.css`) |
| Rose Riot | `rose` | `app/rose.css`, `components/rose/` |
| Gotham Noir | `gotham` | `app/gotham.css`, `components/gotham/` |
| Spider-Verse | `spider` | `app/spider.css`, `components/spider/` |

How it fits together:

- **One list.** `lib/themes.ts` defines the themes and is the only place their ids and names live. It also reads, applies, saves and watches the active theme.
- **Before first paint.** `lib/boot.ts` is an inline script that sets `html[data-theme]` (a `?theme=` link, else the visitor's saved choice, else Gallery), the motion preference and a few capability classes, so nothing flashes or shifts.
- **First visit.** With no saved choice the boot script adds `html.discover`, which opens "Choose your universe" (`components/ThemeDiscovery.tsx`). Afterwards the theme menu in the header (`components/ThemeSwitcher.tsx`) switches themes and can reopen the discovery screen.
- **Tokens.** Colours, type, spacing and motion timings are custom properties in `app/globals.css`; each theme redefines them under `html[data-theme='…']`. Components use tokens, never theme hex values.
- **Theme-only markup** carries `.gallery-only`, `.riot-only`, `.gotham-only` or `.spider-only` (or `.themed-extra` for the three art-directed editions) and is hidden in every other theme by one rule in `app/globals.css`. Component-specific theme styling sits at the end of each component's CSS Module, under `:global(html[data-theme='…'])`.
- **Heavy theme code loads on demand.** The Spider-Verse scene is a separate chunk fetched only while that theme is active, and unmounted when it isn't.

In React, read the theme and motion settings with the hooks in `lib/hooks.ts` (`useTheme`, `useMotionAllowed`); outside React, use `lib/themes.ts` and `lib/motion.ts`.

`/preview/themes` (development only) shows the themes side by side at several viewport sizes.

## Editing content

All copy lives in `content/`:

- `site.ts`: identity, links, navigation and availability line
- `work.ts`: case studies, including the diagram nodes and edges (`diagrams.ts`)
- `profile.ts`: experience, the reliability chapter, About and Off the Clock
- `photos.ts`: Off the Clock photographs. Add a `place` to any plate to show where it was taken

**Draft markers.** Text wrapped in `{{double braces}}` has not been confirmed yet. It renders with a dotted rust underline wherever it appears. Each case study's `pending` list shows as a "Draft notes" box in development only. Clear all of these before launch:

```bash
grep -rn "{{" content/
```

Working notes and questionnaires live in `brief/`, which is git-ignored because they mention internal names.

## Pages and SEO

- `/`: the editorial homepage. Each case study appears as a summary that links to its own page.
- `/work/<slug>`: one full case-study page per entry in `content/work.ts`, statically generated.
- `/off-the-clock`: photographs and interests.
- `sitemap.xml`, `robots.txt`, structured data, social images and icons are generated from the same content.

See [`docs/SEO.md`](docs/SEO.md) for the implementation, the Search Console and Bing setup, and the deployment checklist. Run `npm run seo:check` after every production deploy.

## Motion

- Reveals use CSS transitions triggered by a single IntersectionObserver.
- Scroll-linked effects (the kinetic thread, night-chapter panels, the progress hairline) are throttled to one update per animation frame and never take over scrolling.
- GSAP ScrollTrigger draws the architecture diagrams and drives the Spider-Verse swings; it is imported lazily.
- The hero sculpture (`lib/sculpture.ts`) is plain WebGL2 with no dependencies. It loads after the page is idle, compiles its shaders without blocking, renders only while visible, and falls back to a still image (`public/images/sculpture/`) where WebGL isn't used.
- `prefers-reduced-motion` and **Pause motion** in the nav both turn motion off (`setMotion` in `lib/motion.ts`). The choice is saved, and with motion off everything renders in its final state.
- The intro sequence plays once per session.

## Fonts

Newsreader (display), Instrument Sans (body), JetBrains Mono (captions and labels) and Caveat (Rose Riot's handwriting, referenced only in that theme so other themes never download it), all self-hosted through `next/font`.

## Development

```bash
npm install
npm run dev          # http://localhost:3000
npm run check        # typecheck + lint
npm run build && npm start
```

Production is https://hx4sh.vercel.app (the default in `content/site.ts`). The previous VS Code-style portfolio now lives at https://hx4sh-vs.vercel.app and is linked from Contact. Set `NEXT_PUBLIC_SITE_URL` only to override the canonical URL, for example on a preview deployment.

## Project structure

```
app/            routes, metadata routes, global and per-theme stylesheets
components/     page sections and interface; crew/, rose/, gotham/, spider/ hold theme scenes
content/        all copy and case-study data
lib/            themes, boot script, hooks, motion, sculpture renderer, SEO helpers, OG images
og/             fonts and the portrait used to render social images
scripts/        seo-check.mjs (post-deploy smoke test)
public/         static files (portrait, sculpture stills, Off the Clock photos, résumé)
```

## Assets

- `public/images/harsh-dutt-portrait.jpg`: hero portrait (crop of the original photo)
- `public/images/sculpture/`: still renders of the sculpture, one per theme, for devices without WebGL
- `public/images/otc/`: Off the Clock photos, resized, with all metadata (including GPS) stripped
- `public/resume.pdf`: the latest résumé
- Social images are generated at build time (`app/**/opengraph-image.tsx`, `lib/og.tsx`) from `og/`
- `assets/` (git-ignored): original source photos
