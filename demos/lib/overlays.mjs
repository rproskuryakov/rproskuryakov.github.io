// CSS for the overlays every demo shares: caption pill (#d-cap) and full-screen end card (#d-end).
// They live on <html>, outside <body>, so a camera zoom on the body leaves them in place.
// What goes inside the end card, and any per-viewport tweaks, are up to the demo (its own `css`).
export const defaultTheme = {
  ink: '#1b1e3a',            // caption background, end card text
  paper: '#f3ebda',          // end card background
  endText: null,             // end card text (defaults to ink)
  accent: '#ffc857',         // caption underline
  captionText: '#fdf6e6',
  captionFont: "700 21px/1.2 'Space Mono',monospace",
  ripple: ['#e8590c', 'rgba(255,200,87,.45)'], // border, fill
};

export const overlayCss = t => `
  #d-cap{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483640;pointer-events:none;
    background:${t.ink};color:${t.captionText};font:${t.captionFont};padding:10px 20px;border-radius:6px;
    border-bottom:4px solid ${t.accent};white-space:nowrap;opacity:0}
  #d-end{position:fixed;inset:0;z-index:2147483645;pointer-events:none;background:${t.paper};opacity:0;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px;color:${t.endText ?? t.ink}}`;
