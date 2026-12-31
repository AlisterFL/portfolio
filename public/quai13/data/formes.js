// Dessins de l'épreuve des biscuits, partagés par la télé et les téléphones. Coordonnées de 0 à 480, y vers le bas.
const PI = Math.PI, arc = (x, y, r, a, b, n = 14, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [x + Math.cos(t) * r, y + Math.sin(t) * ry] })
const courbe = (a, c, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * a[k] + 2 * u * t * c[k] + t * t * b[k]) })
const BRUT = {
  poisson: [...arc(210, 240, 118, .42, 2 * PI - .42, 30, 86), [395, 160], [368, 240], [395, 320]],
  voilier: [[240, 96], [352, 280], [262, 280], [262, 306], [376, 306], ...courbe([376, 306], [350, 384], [300, 384]), [180, 384], ...courbe([180, 384], [130, 384], [104, 306]), [240, 306]],
  etoile: Array.from({ length: 10 }, (_, i) => { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 76 : 152; return [240 + Math.cos(a) * r, 252 + Math.sin(a) * r] }),
  phare: [[240, 88], [286, 138], [276, 138], [276, 186], [294, 186], [294, 210], [280, 210], [306, 392], [174, 392], [200, 210], [186, 210], [186, 186], [204, 186], [204, 138], [194, 138]],
}
export const FORMES = Object.keys(BRUT)
/** Contour fermé, découpé en n points à intervalles réguliers. */
export function contour(nom, n = 160) {
  const P = BRUT[nom] || BRUT.etoile, L = P.map((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) }), T = L.reduce((a, b) => a + b, 0), R = []; let i = 0, d = 0
  for (let k = 0; k < n; k++) { const s = k * T / n; while (d + L[i] < s) d += L[i++]; const t = L[i] ? (s - d) / L[i] : 0, a = P[i], b = P[(i + 1) % P.length]; R.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
  return R
}
/** Dessine le biscuit dans sa boîte. fait(i) dit si le point i est gravé ; casse de 0 à 1. */
export function biscuit(x, P, fait, casse = 0) {
  const disque = (r, c) => { x.fillStyle = c; x.beginPath(); x.arc(240, 240, r, 0, 7); x.fill() }; x.clearRect(0, 0, 480, 480); disque(239, '#8b98a6'); disque(228, '#cfd8e0'); disque(219, '#1a2029')
  const g = x.createRadialGradient(190, 170, 30, 240, 240, 215); g.addColorStop(0, '#f0bf62'); g.addColorStop(1, '#c98a2e'); disque(211, g); x.fillStyle = '#a5681e55'; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 14 + i * 4.1; x.beginPath(); x.arc(240 + Math.cos(a) * r, 240 + Math.sin(a) * r, 1.5 + i % 3, 0, 7); x.fill() }
  x.lineCap = x.lineJoin = 'round'; const trait = (c, w, dy, ok) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (ok && !(ok(i) && ok((i + 1) % P.length))) return; x.moveTo(p[0], p[1] + dy); x.lineTo(q[0], q[1] + dy) }); x.stroke() }
  trait('#ffe2a0', 9, 3); trait('#93591a', 9, 0); trait('#3a1d08', 13, 0, fait)
  if (casse > 0) { x.strokeStyle = '#2a1405'; x.lineWidth = 5; for (let k = 0; k < 7; k++) { if (casse * 7 <= k) break; const L = Math.min(1, casse * 7 - k); let a = k * 2.51 + .5, px = 240 + Math.cos(a) * 205, py = 240 + Math.sin(a) * 205; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 6 * L; j++) { const b = a + PI + Math.sin(k * 7 + j * 3.3) * .7; px += Math.cos(b) * 34; py += Math.sin(b) * 34; x.lineTo(px, py) } x.stroke() } }
}
