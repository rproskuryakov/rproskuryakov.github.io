export type Prefs = {
  theme: string;
  accent: string;
  corners: string;
  lines: string;
};
const KEY = "site-prefs";
const DEFAULTS: Prefs = { theme: "auto", accent: "amber", corners: "sharp", lines: "dashed" };

export function readPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS;
  }
}
export function writePrefs(p: Prefs) {
  localStorage.setItem(KEY, JSON.stringify(p));
}
export function applyPrefs() {
  const p = readPrefs();
  const root = document.documentElement;
  const dark =
    p.theme === "dark" ||
    (p.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.dataset.accent = p.accent;
  root.dataset.corners = p.corners;
  root.dataset.lines = p.lines;
}
