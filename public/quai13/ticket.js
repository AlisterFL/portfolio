// Le ticket à gratter géant du gagnant : dessiné ici, sans image. Le vrai est remis en main propre.
import { W } from '/quai13/moteur.js'
const L = 1500, H = 960
function dessine() {
  const cv = document.createElement('canvas'); cv.width = L; cv.height = H; const x = cv.getContext('2d'), rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r) }
  rr(8, 8, L - 16, H - 16, 50); x.fillStyle = '#fff'; x.fill(); rr(30, 30, L - 60, H - 60, 36); x.save(); x.clip()
  let g = x.createLinearGradient(0, 0, L, H); g.addColorStop(0, '#0b7a45'); g.addColorStop(.5, '#12a35c'); g.addColorStop(1, '#075a34'); x.fillStyle = g; x.fillRect(0, 0, L, H)
  x.translate(L / 2, 300); x.fillStyle = '#ffffff18'; for (let i = 0; i < 24; i += 2) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 1400, i * Math.PI / 12, (i + 1) * Math.PI / 12); x.fill() } x.setTransform(1, 0, 0, 1, 0, 0)
  const mot = (t, a, b, f, c, e, bord) => { x.font = `${f}px Titre`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (e) { x.lineWidth = e; x.strokeStyle = bord; x.strokeText(t, a, b) } x.fillStyle = c; x.fillText(t, a, b) }
  const piece = (a, b, r) => { x.fillStyle = '#a86c00'; x.beginPath(); x.arc(a + 5, b + 8, r, 0, 7); x.fill(); x.fillStyle = '#ffc62e'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = '#fff0a8'; x.lineWidth = r * .1; x.beginPath(); x.arc(a, b, r * .78, 0, 7); x.stroke(); mot('€', a, b + r * .04, r * 1.15, '#a86c00') }
  for (const [a, b, r] of [[150, 170, 84], [260, 330, 56], [1345, 175, 84], [1240, 335, 56]]) piece(a, b, r)
  mot('TICKET DE SORTIE', L / 2, 92, 62, '#fff'); g = x.createLinearGradient(0, 140, 0, 440); g.addColorStop(0, '#fff6b0'); g.addColorStop(.5, '#ffc62e'); g.addColorStop(1, '#ff9a1f'); mot('LIBRE', L / 2 + 8, 294, 330, '#0008'); mot('LIBRE', L / 2, 280, 330, g, 44, '#5a1500')
  rr(90, 480, L - 180, 330, 34); x.fillStyle = '#fff7dc'; x.fill()
  for (let i = 0; i < 10; i++) { const a = 215 + (i % 5) * 267, b = 565 + (i / 5 | 0) * 160; g = x.createLinearGradient(a - 110, b - 60, a + 110, b + 60); g.addColorStop(0, '#dfe4ea'); g.addColorStop(.45, '#a9b2bd'); g.addColorStop(.6, '#eef1f5'); g.addColorStop(1, '#98a2ae'); rr(a - 116, b - 62, 232, 124, 26); x.fillStyle = g; x.fill(); mot('€', a, b + 4, 88, '#7f8a97') }
  mot('Valable une fois.', L / 2 - 170, 870, 66, '#fff'); mot('N° 013', L - 230, 870, 52, '#ffe27a'); x.restore(); return cv
}
/** Un grand ticket ; brille() fait passer un reflet dessus. */
export function ticket(o = {}) {
  const g = W.group(o), l = 4.6, h = l * H / L, t = new W.Toile(dessine()); t.colorSpace = 'srgb'; t.anisotropy = 8
  const m = W.mesh(new W.Boite(l, h, .01), new W.Uni({ map: t, transparent: true, toneMapped: false }), { parent: g, cast: false }); m.castShadow = true
  const r = W.mesh(new W.Boite(.42, h * .92, .01), new W.Uni({ color: '#ffffff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), { z: .03, parent: g, cast: false })
  g.brille = () => W.anim(750, k => { r.position.x = (k - .5) * (l - .8); r.material.opacity = .55 * Math.sin(k * Math.PI) }); g.large = l; return g
}
