// Le sang, version dessin animé : gerbes, flaques, taches, traînées et éclaboussures sur l'écran.
import * as T from 'three'
import { rnd } from '/quai13/lib.js'
import { sfx } from '/quai13/sound.js'
import { W, LAB } from '/quai13/moteur.js'

const PI = Math.PI, ROUGE = new T.MeshStandardMaterial({ color: '#b00414', roughness: .18, metalness: .05, emissive: '#4a0008', emissiveIntensity: .5 }), GOUTTE = new T.SphereGeometry(1, 10, 8), CHAIR = new T.MeshStandardMaterial({ color: '#d2464e', roughness: .3 }), OS = new T.MeshStandardMaterial({ color: '#f6ecd6', roughness: .5 })
let formes = null, rang = 0
/** Trois taches irrégulières, dessinées une seule fois. */
export function encre() {
  return formes ||= Array.from({ length: 4 }, () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), N = 40, R = Array.from({ length: N }, () => 74 + rnd(-9, 9)); for (let i = 0; i < 7; i++) { const k = Math.random() * N | 0, h = rnd(14, 32); R[k] += h; R[(k + 1) % N] += h * .85; R[(k + 2) % N] += h * .35; R[(k + N - 1) % N] += h * .5 }
    const P = R.map((r, i) => [128 + Math.cos(i / N * PI * 2) * r, 128 + Math.sin(i / N * PI * 2) * r]), g = x.createRadialGradient(128, 128, 10, 128, 128, 118); g.addColorStop(0, '#7d020d'); g.addColorStop(.75, '#a50514'); g.addColorStop(1, '#c20a1c'); x.fillStyle = g; x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % N], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? x.quadraticCurveTo(...p, ...m) : x.moveTo(...m) }); x.closePath(); x.fill()
    for (let i = 0; i < 9; i++) { const a = rnd(0, 7), r = rnd(92, 118); x.beginPath(); x.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(2, 7), 0, 7); x.fill() }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: .15, metalness: .05, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  })
}
/** Une tache au sol. Elle grandit si ms > 0. */
export function tache(x, z, r = .3, ms = 0, y = .02) {
  const m = W.mesh(new T.PlaneGeometry(2, 2), encre()[Math.random() * 4 | 0], { x, y: y + (rang++ % 60) * .0004, z, rx: -PI / 2, rz: rnd(0, 6), cast: false, s: ms ? .01 : r }); m.renderOrder = 1 + rang % 60; if (ms) W.anim(ms, k => m.scale.setScalar(.02 + r * k), 'out'); return m
}
/** Une gerbe : n gouttes partent de p vers (vx, vz) ; elles tachent le sol (sol = null : au-dessus du vide). */
export function gerbe(p, { n = 40, vx = 0, vz = 0, haut = 4, large = 2, gros = .085, sol = 0, morceaux = 0 } = {}) {
  const L = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(i < morceaux ? pickM(i) : GOUTTE, i < morceaux ? (i % 3 ? CHAIR : OS) : ROUGE), k = Math.random(); m.position.copy(p); m.castShadow = false; const s = i < morceaux ? 1 : gros * (.35 + k); m.scale.setScalar(s); W.root.add(m); L.push({ m, s, x: vx * rnd(.3, 1.2) + rnd(-large, large), y: rnd(.25, 1) * haut, z: vz * rnd(.3, 1.2) + rnd(-large, large), r: rnd(-9, 9), bout: i < morceaux }) }
  let t = 0, nt = 0; const stop = W.tick(dt => {
    t += dt; for (const q of [...L]) { q.y -= 11 * dt; const o = q.m.position; o.x += q.x * dt; o.y += q.y * dt; o.z += q.z * dt; if (q.bout) { q.m.rotation.x += q.r * dt; q.m.rotation.z += q.r * dt } else { const v = Math.min(1.9, 1 + Math.abs(q.y) * .12); q.m.scale.set(q.s / Math.sqrt(v), q.s * v, q.s / Math.sqrt(v)) }
      if (sol != null && o.y < sol + .03 && q.y < 0) { if (q.bout) { o.y = sol + .06; tache(o.x, o.z, .22, 0, sol + .02) } else { q.m.removeFromParent(); if (nt++ < 26) tache(o.x, o.z, q.s * rnd(1.4, 3.6), 0, sol + .02) } L.splice(L.indexOf(q), 1) } }
    if (t > 4 || !L.length) { for (const q of L) q.m.removeFromParent(); stop() } })
}
const OSSELET = new T.CapsuleGeometry(.035, .16, 4, 10), BOUT = new T.IcosahedronGeometry(.075, 1), pickM = i => i % 3 ? BOUT : OSSELET
/** Du sang sur la vitre de la caméra, qui dégouline. */
export function ecran(n = 6) {
  const e = document.createElement('div'); e.className = 'eclabousse'; let s = ''
  for (let i = 0; i < n; i++) { const g = Math.random() < .5, x = g ? rnd(20, 520) : rnd(1400, 1900), y = rnd(170, 820), r = rnd(22, 78), N = 13, P = Array.from({ length: N }, (_, k) => { const a = k / N * PI * 2, q = r * rnd(.72, 1.25); return [x + Math.cos(a) * q, y + Math.sin(a) * q] }); s += `<path d="${P.map((p, k) => { const q = P[(k + 1) % N]; return `${k ? 'Q' + p.map(v => v.toFixed()) + ' ' : 'M'}${((p[0] + q[0]) / 2).toFixed()},${((p[1] + q[1]) / 2).toFixed()}` }).join('')}Z"/><rect class="coule" style="animation-duration:${rnd(1.6, 3).toFixed(1)}s" x="${(x - r * .14).toFixed()}" y="${y.toFixed()}" width="${(r * .3).toFixed()}" height="${(r * rnd(2, 4.5)).toFixed()}" rx="${(r * .15).toFixed()}"/>`; for (let k = 0; k < 4; k++) { const a = rnd(0, 7), d = r * rnd(1.4, 2.3); s += `<circle cx="${(x + Math.cos(a) * d).toFixed()}" cy="${(y + Math.sin(a) * d).toFixed()}" r="${rnd(3, 11).toFixed()}"/>` } }
  e.innerHTML = `<svg viewBox="0 0 1920 1080">${s}</svg>`; LAB.append(e); setTimeout(() => e.remove(), 3400)
}
/** La blessure : trou dans le survêtement, tache qui s'étend, sang sur le visage. */
export function blesse(p) {
  if (p.blesse) return; p.blesse = true; const B = p.bones, colle = (os, geo, mat, x, y, z, s) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (s) m.scale.set(...s); os.add(m); return m }
  // le buste : on place en coordonnées du corps, puis on attache à l'os
  const t = encre()[1].clone(); t.side = 2; const v = new T.Mesh(new T.CylinderGeometry(.284, .284, .42, 24, 1, true, -.75, 1.5), t); v.position.set(0, .68, .016); p.root.add(v); v.updateMatrixWorld(true); B.buste.attach(v); v.renderOrder = 70
  const trou = new T.Mesh(new T.SphereGeometry(.055, 16, 12), new T.MeshStandardMaterial({ color: '#2a0004', roughness: .3 })); trou.position.set(.03, .7, .29); trou.scale.z = .4; p.root.add(trou); trou.updateMatrixWorld(true); B.buste.attach(trou)
  const face = (x, y) => .37 + y && Math.sqrt(Math.max(0, 1 - (x / .44) ** 2 - (y / .42) ** 2)) * .405
  for (const [x, y, r, h] of [[.07, -.3, .02, .1], [-.05, -.32, .016, .07], [.24, .16, .045, .05], [.27, .06, .018, .12], [-.27, -.06, .03, .03], [-.2, .24, .022, .022]]) colle(B.tete, GOUTTE, ROUGE, x, .37 + y, face(x, y) + .004, [r, h * .6, .014])
}
/** Mort pour de bon : yeux en croix, membres mous, flaque qui s'étend, le sang jaillit encore par à-coups. */
export function meurt(p, { flaque = 1.15, jets = true, sol = 0 } = {}) {
  p.play('mort'); p.visage('mort'); blesse(p); const o = p.position; p.flaque = tache(o.x + (p.rotation.z > 0 ? -.75 : .75) * p.scale.x, o.z + .1, flaque, jets ? 3200 : 1, sol + .015); if (!jets) return
  let t = 0, n = 0; const v = new T.Vector3(), stop = W.tick(dt => { t += dt; if (t > 2.6 || !p.parent) return stop(); if (t > n * .11) { n++; const force = Math.max(0, Math.sin(t * 7)) * (1 - t / 2.8); if (force > .15) { p.bones.buste.getWorldPosition(v); v.y += .22; gerbe(v, { n: 3, haut: 1.5 + force * 3.4, large: .55, gros: .06, sol }) } } })
}
/** Traîne un corps et laisse une longue trace. */
export function traine(p, to, ms, e = 'in') { let lx = p.position.x; const stop = W.tick(() => { const o = p.position; if (Math.abs(o.x - lx) > .24) { const k = (o.x + lx) / 2, m = tache(k, o.z + rnd(-.06, .06), 1, 0, .012); m.scale.set(.34, rnd(.2, .3), 1); m.rotation.z = 0; lx = o.x } }); return W.to(p, to, ms, e).then(stop) }
/** Il s'écrase tout en bas : une colonne de sang remonte du vide. */
export function ecrase(x, z = 0, y = -5) { sfx.squish({ v: 1, r: .7 }); sfx.thud({ v: .9, r: .7 }); W.shake = Math.max(W.shake, .3); gerbe(new T.Vector3(x, y, z), { n: 80, haut: 15, large: 1.5, gros: .15, sol: null, morceaux: 9 }); ecran(4) }
export { T }
