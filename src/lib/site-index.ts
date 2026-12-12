import { getCollection } from "astro:content";
import { PROFILE } from "@/lib/profile";

export const SITE_URL = "https://rproskuryakov.github.io";

export async function getPosts() {
  return (await getCollection("blog", (p) => !p.data.draft)).sort(
    (a, b) => b.data.pubDatetime.getTime() - a.data.pubDatetime.getTime(),
  );
}
export async function getProjects() {
  return (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);
}
export { PROFILE };
