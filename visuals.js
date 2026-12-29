// A decorative filament mark. Route geometry and charts are rendered separately.
let cachedMark;
export function filament() {
  if (cachedMark) return cachedMark;
  const curves = Array.from({ length: 52 }, (_, i) => {
    const phase = (i * Math.PI) / 26;
    const path = Array.from({ length: 97 }, (_, j) => {
      const t = (j * Math.PI) / 48;
      const radius =
        76 + 14 * Math.sin(3 * t + phase) + 10 * Math.cos(2 * t - phase);
      const x = radius * Math.cos(t) + 18 * Math.cos(phase + t);
      const y = radius * Math.sin(t) + 14 * Math.sin(phase - t);
      return (j ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join("");
    return `<path d="${path}Z" stroke="hsl(${164 + i * 1.96} 94% 76%)" stroke-opacity=".61" stroke-width=".85"/>`;
  }).join("");
  return (cachedMark = `<svg class="filament" viewBox="-135 -135 270 270" aria-hidden="true" fill="none"><circle r="125" stroke="#a3cfff55" stroke-dasharray="1 6"/><g class="ribbon">${curves}</g><path fill="#caffef" d="M0-26Q3-3 25 0Q3 3 0 26Q-3 3-25 0Q-3-3 0-26"/></svg>`);
}
export const spark = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M10 2Q11 11 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M20 0Q20 4 24 5Q20 5 20 10Q19 5 15 5Q19 4 20 0"/></svg>`;
export function contours() {
  return `<svg class="contours" viewBox="0 0 500 320" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<path d="M-20 ${i * 15 - 110} Q70 ${i * 11 + 25} 168 ${i * 14 - 45} T360 ${i * 12 + 59} T550 ${i * 16 - 32}" fill="none" stroke="#468e9c" stroke-opacity=".15"/>`).join("")}</svg>`;
}
export function trialPlot(r, n) {
  const finished = Math.round((r.ontime * n) / 100),
    met = Math.round((r.success * n) / 100);
  const bands = [
    ["Every owner met", met, "#007e70"],
    ["On time, missed owner", finished - met, "#8187dd"],
    ["Over time", n - finished, "#dc8541"],
  ];
  let offset = 0;
  const dots = bands
    .map(([, count, color]) => {
      let path = "";
      for (let i = 0; i < count; i++) {
        const j = offset + i;
        path +=
          "M" + ((j % 50) * 8 + 2) + " " + (Math.floor(j / 50) * 6 + 2) + "h3";
      }
      offset += count;
      return `<path d="${path}" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/>`;
    })
    .join("");
  return `<div class="trials"><svg viewBox="0 0 400 120" aria-hidden="true">${dots}</svg><div>${bands.map(([name, count, color]) => `<span><i style="background:${color}"></i>${name} <strong>${count}</strong></span>`).join("")}</div></div>`;
}
