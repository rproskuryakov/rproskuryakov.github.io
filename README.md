# rproskuryakov.github.io

Personal portfolio and blog, built with [Astro](https://astro.build/), Tailwind CSS v4 and MDX. The layout follows `Website Design Guide.md`.

- Posts: `src/data/blog/*.mdx` (set `draft: true` to hide one)
- Projects: `src/data/projects/*.mdx` (frontmatter only; see `src/content.config.ts`)
- Profile, experience and skills: `src/lib/profile.ts`

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm verify    # type check and build; run before pushing
```

Pushes to `main` build the site and publish `dist/` to the `gh-pages` branch.
