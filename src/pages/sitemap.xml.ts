import type { APIRoute } from "astro";
import { SITE_URL, getPosts, getProjects } from "@/lib/site-index";

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const projects = await getProjects();
  const urls: { loc: string; lastmod?: Date }[] = [
    { loc: "/" },
    { loc: "/experience" },
    { loc: "/projects" },
    { loc: "/articles", lastmod: posts[0]?.data.pubDatetime },
    ...projects.map((p) => ({ loc: `/projects/${p.id}` })),
    ...posts.map((p) => ({ loc: `/articles/${p.id}`, lastmod: p.data.pubDatetime })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${SITE_URL}${u.loc === "/" ? "/" : u.loc}</loc>${
          u.lastmod ? `\n    <lastmod>${u.lastmod.toISOString().slice(0, 10)}</lastmod>` : ""
        }\n  </url>`,
    )
    .join("\n");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`,
    { headers: { "Content-Type": "application/xml; charset=utf-8" } },
  );
};
