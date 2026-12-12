import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { SITE } from "@/lib/config";
import { getPosts } from "@/lib/site-index";

export async function GET(context: APIContext) {
  const posts = await getPosts();
  return rss({
    title: `${SITE.title}: posts`,
    description: SITE.description,
    site: context.site!,
    items: posts.map((p) => ({
      title: p.data.title,
      description: p.data.description,
      pubDate: p.data.pubDatetime,
      link: `/articles/${p.id}`,
      categories: p.data.tags,
    })),
    trailingSlash: false,
    customData: "<language>en</language>",
  });
}
