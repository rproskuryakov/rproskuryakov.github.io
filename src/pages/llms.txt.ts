import type { APIRoute } from "astro";
import { SITE_URL, getPosts, getProjects } from "@/lib/site-index";
import { PROFILE } from "@/lib/profile";

export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const projects = (await getProjects()).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const lines = [
    `# ${PROFILE.name}`,
    "",
    `> ${PROFILE.role} in ${PROFILE.location}. Works on search, recommender systems and ML infrastructure. Writes about ranking evaluation (interleaving, A/B-testing) and model serving (Triton Inference Server, ONNX).`,
    "",
    "Personal portfolio and technical blog. Open to part-time and project work.",
    "",
    "## Pages",
    "",
    `- [Home](${SITE_URL}/): about, selected projects and contact links`,
    `- [Experience](${SITE_URL}/experience): work history, skills and education`,
    `- [Projects](${SITE_URL}/projects): all projects`,
    `- [Posts](${SITE_URL}/articles): all blog posts`,
    `- [RSS feed](${SITE_URL}/rss.xml): the latest posts`,
    "",
    "## Posts",
    "",
    ...posts.map(
      (p) => `- [${p.data.title}](${SITE_URL}/articles/${p.id}): ${p.data.description}`,
    ),
    "",
    "## Projects",
    "",
    ...projects.map(
      (p) => `- [${p.data.name}](${SITE_URL}/projects/${p.id}): ${p.data.description}`,
    ),
    "",
    "## Contact",
    "",
    ...PROFILE.links
      .filter((l) => l.href.startsWith("http"))
      .map((l) => `- [${l.label}](${l.href})`),
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
