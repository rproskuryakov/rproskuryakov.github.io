import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";

const blog = defineCollection({
  loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/data/blog" }),
  schema: z.object({
    title: z.string(),
    description: z.string().default(""),
    pubDatetime: z.coerce.date(),
    category: z.string().default("notes"),
    tags: z.array(z.string()).default(["others"]),
    series: z.string().optional(),
    image: z.string().optional(),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: "**/*.mdx", base: "./src/data/projects" }),
  schema: z.object({
    name: z.string(),
    description: z.string(),
    outcome: z.string().optional(),
    why: z.string().optional(),
    what: z.string().optional(),
    next: z.string().optional(),
    kind: z.enum(["work", "personal"]),
    role: z.string(),
    period: z.string(),
    collaborators: z.array(z.object({ name: z.string(), url: z.string().url(), role: z.string().optional() })).default([]),
    technologies: z.array(z.string()),
    points: z.array(z.string()).min(1),
    workedOn: z.array(z.string()).min(1),
    learned: z.array(z.string()).min(1),
    type: z.enum(["core", "side"]),
    order: z.number(),
    image: z.string().optional(),
    youtubeId: z.string().optional(),
    mobileYoutubeId: z.string().optional(),
    videoAspect: z.enum(["16/10", "16/9"]).default("16/10"),
    sourceCode: z.string().url().optional(),
    preview: z.string().url().optional(),
  }),
});

export const collections = { blog, projects };
