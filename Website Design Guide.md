# Design Guide: Personal Portfolio and Technical Blog

Handoff document for Claude (or any developer) to build the site. It describes the target structure, the visual system, the base theme to start from, the changes already prototyped, and the open items.

## 0. How to read this document

- Items marked **[Verified]** were checked by running or inspecting the code or live demo during the design session.
- Items marked **[Source claim]** come from a theme listing, README or search snippet and were not independently checked.
- Items marked **[Placeholder]** are invented sample content that must be replaced with the owner's real content.
- Section 10 lists every source with its URL.

---

## 1. Goal and audience

A single personal site for an ML / MLOps engineer based in Tbilisi, Georgia. It serves two purposes:

1. **Portfolio:** show projects and make it easy to get in touch for part-time and project work.
2. **Technical blog:** publish MDX posts (notes, decisions, post-mortems) with code blocks.

Design priorities, in order: readable, fast, simple to maintain, a distinctive but restrained engineering look.

## 2. Required site structure

The owner specified this structure explicitly.

| Page | Route | Contents |
|---|---|---|
| Home | `/` | Short description of the owner, then a **Projects** section of cards (each with a summary and a link to its own page), then **Contact** details at the bottom |
| Posts | `/articles` (rename label to "Posts") | Dedicated page listing all blog posts (MDX) |
| CV | `/cv` | Dedicated page: experience timeline, skills / tech stack, education |
| Project detail | `/projects/<slug>` | One page per project, linked from its card |
| Projects index | `/projects` | Optional full list (the theme already ships it) |

**Header navigation (in this order):** Home, Projects, Posts, CV, Contact.

- **Projects** links to `/#projects` (anchor to the home-page section).
- **Contact** links to `/#contact` (anchor to the contact block at the bottom of the home page).
- Anchors must work from every page, so use absolute `/#...` hrefs and a scroll margin on section headings (the theme already uses `scroll-mt-20`).

**Home page section order:**

1. Terminal-style banner (optional flourish, see section 6)
2. Profile header (avatar, slogan, name, role)
3. Hero extras: availability badge, call-to-action button, stat row
4. About (short bio plus "currently" list)
5. Projects (cards: title, summary, tech badges, thumbnail, link)
6. Contact (link grid: email with copy button, GitHub, LinkedIn, CV, etc.)
7. Footer

A desktop-only section rail on the left lists: about, projects, contact.

## 3. Base theme

**Use:** "Sleek & Minimal Developer Portfolio Website" by Louai Boumediene, live at louai.tech. Source repository: https://github.com/Louai-Zokerburg/louai.

Why this base:

- The home page, Posts page, project pages and CV content already exist as separate components, so the required structure is mostly rearrangement.
- Blueprint look: thin dashed grid lines, mono labels, black and white plus one accent. This is the closest match to the owner's favourite design (the Structural theme).
- MDX for posts and projects, Pagefind search, reading progress bar, table of contents, view transitions. [Source claim] per the [Astro theme listing](https://astro.build/themes/details/sleek-minimal-developer-portfolio-website/); the build, dark mode, nav and rendered pages were **[Verified]** by running a build.

Stack **[Verified]** from the repo: Astro 5, Tailwind CSS v4 (CSS-first, no `tailwind.config`), TypeScript strict, MDX, Pagefind, `lucide-react` used only to render static SVG icons, pnpm. Node 22 is required (the build failed on Node 20).

### Licence warning (must resolve before launch)

**[Verified]** The repository contains no LICENSE file and no licence field in `package.json` or the README. The Astro listing only says "Free". Without an explicit licence, reuse is not clearly permitted. Before building on it, open an issue on the repository asking the author to add a licence (MIT would be typical), or get written permission. If that fails, rebuild the same layout from scratch using the visual rules in this guide (nothing here depends on copying his code).

## 4. Visual system

### 4.1 Principles

- Monochrome plus **one accent colour**. Accent only for small highlights: active nav underline, the `//` before section labels, list chevrons, focus rings, the availability dot, the banner cursor. Never for body text, backgrounds or large areas.
- Thin lines carry the structure: a centred `max-w-3xl` column with side borders (`md:border-x`) and dashed horizontal separators between sections.
- Mono type for labels and metadata; sans for reading text.
- Flat: no shadows, no gradients. Hover states change colour or background tint only.

### 4.2 Colour tokens **[Verified]** (from `src/styles/global.css` and the repo's AGENTS.md)

shadcn-style HSL tokens (`--background`, `--foreground`, `--muted`, `--muted-foreground`, `--border`, `--primary`, etc.) plus two extras:

- `brand`: for text, borders, focus rings. Amber `#995A00` in light mode, `#FFB547` in dark mode. Chosen so small text keeps WCAG AA contrast; do not lighten it.
- `brand-fill`: `#FFB547` in both themes, for filled shapes only (banner cursor, "current" dot, progress bar). Never put text on it.

The accent can be changed per visitor (amber, emerald, blue, violet, rose) by `html[data-accent]` overrides of `--brand` and `--brand-fill`. To set a permanent site accent, change the default values in `:root` and `.dark`.

Always use theme tokens (`bg-background`, `text-muted-foreground`, `border`), never hard-coded colours.

### 4.3 Typography

- Fonts declared in `global.css` **[Verified]**: Geist Sans (body), Roboto Condensed, JetBrains Mono (labels and metadata).
- The mockup also rendered the owner name in a serif display face (visible in screenshots); check `global.css` before changing it.
- Section labels follow one pattern: mono, small, muted, prefixed with a brand-coloured `//`, for example `// about`, `// contact`.
- Post bodies use the typography plugin plus `src/styles/mdx.css`. Code blocks use Shiki with `github-light` and `github-dark`.

### 4.4 Shape and spacing

- Corners come from one place: use `rounded-sm/md/lg/xl` (they read `--radius-*`, set to 0 in "sharp" mode) and `rounded-round` for pills and circles. Never use bare `rounded`, and use `rounded-full` only for the avatar and status dots.
- Content column: `max-w-3xl`, section padding `p-4`, dashed separators via the `Pattern` component.
- Lines: dashed by default, optionally solid (visitor setting).

### 4.5 Dark mode and visitor settings

- Dark mode is the `.dark` class on `<html>`, set before paint from `localStorage` key `site-prefs`.
- A "Customize" panel (palette icon in the header) lets visitors choose theme (light / dark / auto), accent colour, sharp or soft corners, and dashed or solid lines.
- Theme switch uses a circle-reveal view transition; with reduced motion it switches instantly.

### 4.6 Motion

- Every `Box` slides in on scroll (pure CSS, `animation-timeline: view()`); pass `reveal={false}` to opt out.
- Add `motion-reduce:animate-none` or `motion-reduce:transition-none` to anything that animates.
- Never animate `opacity` on text.
- No `transition:name` morphs between pages; the default crossfade only.

## 5. Components to build or change

All items below were prototyped and built successfully **[Verified]** (`astro build` completed, pages rendered and screenshotted in light and dark).

| Change | File | Notes |
|---|---|---|
| Navigation | `src/lib/constants/index.ts` (`NAV_LINKS`) | Home `/`, Projects `/#projects`, Posts `/articles`, CV `/cv`, Contact `/#contact` |
| Section rail | same file (`HOME_SECTIONS`) | `about`, `featured-projects` (label "projects"), `contact` |
| Home page | `src/pages/index.astro` | Order: Banner, Profile, HeroExtras, About, FeaturedProjects, Contact. Experience, LatestArticles and TechStack removed from home |
| Profile header | `src/components/profile.astro` | Trimmed to avatar, slogan, name, role; link grid moved out |
| Contact block | `src/components/sections/contact.astro` (new) | `// contact` heading with `id="contact"`, then the link grid (employer, CV link, GitHub, LinkedIn, X, email with copy button) |
| Hero extras | `src/components/sections/hero-extras.astro` (new) | Availability badge, call-to-action button, stat row (section 5.1) |
| CV page | `src/pages/cv.astro` (new) | `PageLayout` with Experience, then TechStack |
| Avatar | `src/components/ui/louai-avatar.astro` | Replaced by an initials placeholder |
| Content | `src/lib/constants/profile.ts`, `experience.ts`, `src/data/projects/*.mdx` | Placeholder content |

The Posts page (`src/pages/articles/`), categories, series and project detail layout are unchanged from the theme.

### 5.1 Ideas borrowed from the Upstream demo

Seen on the live demo at https://upstream-vert.vercel.app/ (hero and the start of its open-source section only; its other pages and phone layout were not checked):

- **Availability badge:** a pill beside or under the name, with a pulsing dot. Text in the mockup: "Open to part-time and project work from January" **[Placeholder]**. Pulse stops under reduced motion.
- **Call-to-action button:** a dark filled button ("Get in touch") that scrolls to `#contact`, next to an "or email" line.
- **Stat row:** four cells under the hero with a large number and a mono caption. Mockup values **[Placeholder]**: 6 yrs in ML / MLOps, 2M requests / day served, 12 models in production, 30+ posts written. Use only numbers that can be defended. On phones the row wraps to two columns.

Not adopted: the floating pill navigation (the anchored header is needed), and the pull request cards and open-source section (only relevant for open-source contributors).

## 6. Content model

Frontmatter is validated by zod in `src/content.config.ts`; a wrong field fails the build.

**Posts** (`src/data/blog/*.md|mdx`): `title`, `description`, `pubDatetime`, `category`, `tags` (default `["others"]`), optional `series`, `image`, `draft`. The filename is the URL (`sql-guide.mdx` becomes `/articles/sql-guide`); use lowercase kebab-case.

**Projects** (`src/data/projects/*.mdx`): `name`, `description`, `kind` (`work` | `personal`), `role`, `period`, `technologies[]`, `points[]` (min 1), `workedOn[]` (min 1), `learned[]` (min 1), `type` (`core` | `side`), optional `image`, `sourceCode`, `preview`. Frontmatter only, no body; one shared layout renders every project. Images are public paths such as `/og-images/projects/<slug>.jpg`.

**Profile, experience, tech stack, nav, socials:** `src/lib/constants/` (`profile.ts`, `experience.ts`, `tech-stack.ts`, `index.ts`). Site title, description and default Open Graph image: `src/lib/config.ts`.

Banner: `PROFILE_INFO.terminal` is a list of commands typed out in the banner. The mockup still shows the original `~/louai $` prompt text; change it to the owner's name.

## 7. Engineering rules (from the theme's AGENTS.md **[Verified]**)

- pnpm only (never npm or yarn). Commands: `pnpm dev`, `pnpm verify` (type check, lint, build; run before calling any change done), `pnpm screenshots` (project preview images).
- Imports use the `@/` alias for `src/`. Class names via `cn()` or `class:list`, never template strings.
- No React islands and no `client:*` directives. Interactivity goes in `.astro` `<script>` blocks that run on `astro:page-load` (the router keeps the page alive, so `DOMContentLoaded` fires only once). Scripts that add listeners to `document` or `window` must remove them on the next navigation.
- Respect `prefers-reduced-motion` everywhere.
- Keep `<ClientRouter />` view transitions; `html` carries the page background to avoid a white flash.

## 8. Performance, accessibility and SEO targets

- Static output, no client framework, Pagefind search (built after the build step).
- Keep body text at AA contrast or better (the accent token rules in section 4.2 exist for this).
- Open Graph images per post and project, sitemap, RSS if wanted (not confirmed in the theme; check before promising it).
- Target Lighthouse 100 on performance, accessibility, best practices and SEO for static pages (the Astro Nano theme advertises this; this theme's own scores were **not measured**).

## 9. Open items and known gaps

1. **Licence** (section 3). Blocker.
2. **Replace all placeholders:** name, role, slogan, about text, "currently" lines, banner commands, email, social links, employer link, avatar, stat numbers, availability text, experience, tech stack, projects.
3. **Project thumbnails** still show the original author's screenshots. Replace them, or run `pnpm screenshots` against the owner's real project URLs.
4. **Project card links** point to `/projects/<slug>`; the three placeholder project slugs still carry the original file names (`activepieces`, `hyko-ai-automation`, `louai-website`). Rename the files and update any references.
5. **Not yet checked:** project detail pages, the Posts page and article layout, search, the Customize panel, phone widths, and the contact copy-email button after the move.
6. **Footer** still reads "Built by Louai.b" with a source link; replace or keep attribution according to the licence outcome.
7. **Deployment** target is undecided in this session (the owner has used Cloudflare Pages in a related project); static output works on any static host.
8. **Optional later:** a real activity heatmap (needs a build-time GitHub data fetch), per-post type tags (note / decision / post-mortem) if the owner wants Structural's typed docs list.

## 10. Sources

Reference design the owner liked:

- Structural theme demo (the look the owner loves; judged too complex to adopt as-is): https://astro-structural.arpitflex.workers.dev/ . Its layout was inspected in a browser: visible 12-column grid, wide-set headline, mono labels, heatmap, docs list, career trace.

Base theme:

- Live site and demo: https://louai.tech/
- Source repository (code, `AGENTS.md`, `src/styles/global.css`, content schemas read directly): https://github.com/Louai-Zokerburg/louai
- Astro theme listing (feature list, stack, usage notes): https://astro.build/themes/details/sleek-minimal-developer-portfolio-website/
- Author's write-up: https://dev.to/louaiboumediene/sleek-minimal-developer-portfolio-website-54k2

Design ideas:

- Upstream demo (availability badge, stat row, CTA, expandable project cards, pill nav): https://upstream-vert.vercel.app/

Alternatives evaluated and rejected (for context):

- Astro Keel (restyled toward Structural; owner found the result too busy): https://github.com/kpab/astro-keel and demo https://kpab.github.io/astro-keel/
- Astro Mono: https://preview.astro.build/themes/details/mono/ (demo https://astro-mono-theme.vercel.app/)
- Astro Nano: https://github.com/markhorn-dev/astro-nano (demo https://astro-nano-demo.vercel.app/); a [theme roundup](https://xocothemes.com/blog/best-astro-blog-themes/) reports no commits since June 2025.
- AstroPaper: https://github.com/satnaing/astro-paper (demo https://astro-paper.pages.dev/)
- Astro Cactus: https://astro-cactus.chriswilliams.dev/
- Astro Micro: https://astro-micro.vercel.app/
- astro-erudite: https://astro-erudite.vercel.app/
- Theme directory used for discovery: https://astro.build/themes/

## 11. Prompt to hand to Claude

> Build the personal site described in this guide on top of the theme in `https://github.com/Louai-Zokerburg/louai`, but only after the licence question in section 3 is resolved (or rebuild the layout from scratch if not). Follow sections 2, 4, 5 and 7 exactly. Use my real content wherever a placeholder is marked. Run `pnpm verify` before reporting done, check the home page, Posts page, a project page, the CV page and phone widths in a browser, and tell me which items from section 9 remain open.
