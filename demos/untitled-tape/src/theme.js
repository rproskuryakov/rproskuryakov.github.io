// Look shared by both Untitled Tape compositions; the end card is sized per layout.
const fonts = "@import url('https://fonts.googleapis.com/css2?family=Archivo+Black&family=Space+Mono:wght@400;700&display=block');";
export const theme = {
  bg: '#1b1e3a', text: '#fdf6e6', badge: '#ffc857', badgeText: '#1b1e3a', font: "'Space Mono', monospace",
  css: fonts, fonts: ["900 76px 'Archivo Black'", "700 38px 'Space Mono'", "400 22px 'Space Mono'"],
};

// [logo, logo box padding, url, stat, cta, gap] sizes in canvas px
export const endCard = ([logo, pad, url, stat, cta, gap]) => `
<style>
.end{background:#f3ebda;color:#1b1e3a;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${gap}px;text-align:center}
.end .logo{font:900 ${logo}px/1 'Archivo Black',sans-serif}
.end .logo span{background:#ffc857;padding:${pad[0]}px ${pad[1]}px;margin-left:${pad[1] * 0.8}px}
.end .url{font:700 ${url}px 'Space Mono',monospace}
.end .stat{font:400 ${stat}px 'Space Mono',monospace;letter-spacing:${stat / 11}px}
.end .cta{font:700 ${cta}px 'Space Mono',monospace;background:#ffc857;padding:${cta * 0.3}px ${cta * 0.75}px;border-radius:6px}
</style>
<div class="logo">UNTITLED<span>TAPE</span></div><div class="url">untitledtape.com</div><div class="stat">18K ARTISTS · 2M TRACKS</div><div class="cta">Free. Describe a mood. Keep digging.</div>`;
