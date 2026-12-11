import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

export default defineConfig({
  site: "https://rproskuryakov.github.io",
  trailingSlash: "never",
  integrations: [mdx(), sitemap()],
  vite: { plugins: [tailwindcss()] },
  redirects: {
    "/posts": "/articles",
    "/posts/interleaving-evaluation-tool-nobody-talks-about":
      "/articles/interleaving-evaluation-tool-nobody-talks-about",
    "/posts/triton-sentence-transformer":
      "/articles/triton-sentence-transformer",
    "/about": "/experience",
    "/cv": "/experience",
  },
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid", "math"],
    },
    shikiConfig: {
      themes: { light: "github-light", dark: "github-dark" },
    },
  },
});
