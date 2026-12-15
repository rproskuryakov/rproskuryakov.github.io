// Look shared by both Kartuli compositions; the end card is sized per layout.
const font = "'Noto Sans Georgian'";
export const theme = {
  bg: '#4a0f1f', text: '#fff6e6', badge: '#e8b54a', badgeText: '#4a0f1f',
  font: `${font}, system-ui, sans-serif`,
  css: "@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Georgian:wght@400;600&display=block');",
  fonts: [[`600 34px ${font}`, 'ქართული ძიება'], `500 27px ${font}`],
};

const star = '<svg viewBox="-12 -12 24 24" fill="none" stroke="#e8b54a" stroke-width="1.6"><path d="M0-11 2.6-6.3 7.8-7.8 6.3-2.6 11 0 6.3 2.6 7.8 7.8 2.6 6.3 0 11-2.6 6.3-7.8 7.8-6.3 2.6-11 0-6.3-2.6-7.8-7.8-2.6-6.3Z"/><circle r="2.2" fill="#e8b54a"/></svg>';
// sizes in canvas px: star, title, url, gap
export const endCard = ([s, title, url, gap]) => `
<style>
.end{background:#4a0f1f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${gap}px;font-family:${font},system-ui,sans-serif}
.end svg{width:${s}px;height:${s}px}
.end .t{font-size:${title}px;font-weight:600}
.end .u{font-size:${url}px;color:#f0d9b0}
</style>
${star}<div class="t">ქართული ძიება</div><div class="u">kartulidzeba.app</div>`;
