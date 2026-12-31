// Expressions du visage : gros yeux de dessin animé, paupières, sourcils, bouches, rougeur, fumée, larmes…
// Un visage n'est construit que la première fois qu'un personnage en a besoin (perso.visage('rage')).
import * as THREE from 'three'
const G = THREE, PI = Math.PI, HR = [.44, .42, .405] // demi-tailles de la tête (x, y, z)
const surf = (x, y, off = 0) => new G.Vector3(x, y, HR[2] * Math.sqrt(Math.max(0, 1 - (x / HR[0]) ** 2 - (y / HR[1]) ** 2)) + off)
const M = (color, o = {}) => new G.MeshStandardMaterial({ color, roughness: .45, side: 2, ...o })
const BLANC = M('#ffffff', { roughness: .15 }), IRIS = M('#5a3a22'), NOIR = M('#17131f', { roughness: .2 }), REFLET = new G.MeshBasicMaterial({ color: '#ffffff' }), BOUCHE = M('#5c0f1e'), DENT = M('#ffffff', { roughness: .3 }), LANGUE = M('#f0707c'), VEINE = M('#c8102e', { emissive: '#c8102e', emissiveIntensity: .35 }), VAPEUR = M('#ffffff', { roughness: 1, emissive: '#ffffff', emissiveIntensity: .35 }), LARME = M('#5cc4ff', { roughness: .1, emissive: '#2a8fd8', emissiveIntensity: .3 })
const BOULE = new G.SphereGeometry(1, 28, 20), DOME = new G.SphereGeometry(1.07, 28, 14, 0, PI * 2, 0, PI / 2), CAL = a => new G.SphereGeometry(1.02, 24, 6, 0, PI * 2, 0, a).rotateX(PI / 2), CI = CAL(.56), CP = CAL(.34), PETITE = new G.SphereGeometry(1, 12, 10)

/** Forme plate collée sur le visage, centrée en (0, cy) pour pouvoir s'ouvrir et se fermer. */
function plaque(pts, cy, off, mat) {
  const n = pts.length, R = 5, v = [], f = [], c = pts.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); const put = (x, y) => { const p = surf(x, y, off); v.push(p.x, p.y - cy, p.z) }
  put(...c); for (let r = 1; r <= R; r++) for (const p of pts) put(c[0] + (p[0] - c[0]) * r / R, c[1] + (p[1] - c[1]) * r / R)
  for (let i = 0; i < n; i++) { f.push(0, 1 + i, 1 + (i + 1) % n); for (let r = 0; r < R - 1; r++) { const a = 1 + r * n + i, b = 1 + r * n + (i + 1) % n; f.push(a, a + n, b + n, a, b + n, b) } }
  const g = new G.BufferGeometry(); g.setAttribute('position', new G.Float32BufferAttribute(v, 3)); g.setIndex(f); g.computeVertexNormals(); return new G.Mesh(g, mat)
}
const trait = (pts, cy, r, mat = BOUCHE) => new G.Mesh(new G.TubeGeometry(new G.CatmullRomCurve3(pts.map(([x, y]) => surf(x, y, .008).add(new G.Vector3(0, -cy, 0)))), 26, r, 8), mat)
const rond = (cy, rx, ry, e = 1, n = 32) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** e * rx, cy + Math.sign(s) * Math.abs(s) ** e * ry] })
const lune = (h, b, w, y, n = 16) => [...Array.from({ length: n + 1 }, (_, i) => { const u = -1 + 2 * i / n; return [u * w, y - h * (1 - u * u)] }), ...Array.from({ length: n - 1 }, (_, i) => { const u = 1 - 2 * (i + 1) / n; return [u * w, y - b * (1 - u * u)] })]
const barres = (n, w, cy, y0, y1, off) => Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * w, f = v => typeof v === 'function' ? v(x) : v; return trait([[x, f(y0)], [x, (f(y0) + f(y1)) / 2], [x, f(y1)]], cy, .0042, NOIR).translateZ(off) })
const Y = -.225
const BOUCHES = {
  hurle: () => [plaque(rond(Y - .015, .15, .125, .8), Y, .014, BOUCHE), plaque(rond(Y - .085, .075, .04), Y, .021, LANGUE), plaque([[-.11, Y + .092], [.11, Y + .092], [.1, Y + .052], [-.1, Y + .052]], Y, .024, DENT), plaque([[-.07, Y - .112], [.07, Y - .112], [.08, Y - .088], [-.08, Y - .088]], Y, .026, DENT)],
  grince: () => [plaque(rond(Y, .15, .068, .55), Y, .012, NOIR), plaque(rond(Y, .136, .054, .5), Y, .02, DENT), ...barres(6, .042, Y, Y + .05, Y - .05, .017), trait([[-.13, Y], [0, Y], [.13, Y]], Y, .0045, NOIR).translateZ(.017)],
  sadique: () => { const h = x => Y + .07 - .05 * (1 - (x / .19) ** 2), b = x => Y + .07 - .16 * (1 - (x / .19) ** 2); return [plaque(lune(.045, .17, .2, Y + .075), Y, .012, NOIR), plaque(lune(.055, .155, .178, Y + .07), Y, .02, DENT), ...barres(7, .045, Y, h, b, .017)] },
  rire: () => [plaque(lune(.01, .2, .16, Y + .08), Y, .013, BOUCHE), plaque(rond(Y - .06, .07, .035), Y, .02, LANGUE), plaque([[-.14, Y + .072], [.14, Y + .072], [.115, Y + .032], [-.115, Y + .032]], Y, .023, DENT)],
  moue: () => [trait([[-.11, Y - .05], [-.06, Y + .012], [0, Y + .03], [.06, Y + .012], [.11, Y - .05]], Y, .016)],
  plat: () => [trait([[-.1, Y - .008], [-.04, Y + .008], [.03, Y - .006], [.1, Y + .014]], Y, .014)],
  o: () => [plaque(rond(Y, .058, .075), Y, .014, BOUCHE)],
  parle: () => [plaque(rond(Y, .09, .06), Y, .014, BOUCHE), plaque(rond(Y - .03, .05, .022), Y, .02, LANGUE)],
  langue: () => [trait([[-.1, Y + .02], [0, Y - .012], [.1, Y + .02]], Y, .014), plaque(rond(Y - .065, .042, .07, .8), Y, .024, LANGUE)],
}
// h ouverture (0 fermé, 1 grand ouvert) · p inclinaison des paupières (+ = méchant) · b paupière du bas · t taille des yeux · r pupille · x y regard
// sy sa sourcils (hauteur, inclinaison) · as un sourcil plus haut que l'autre · m bouche · ro couleur au visage · tr tremblement
const BASE = { h: .8, p: 0, b: 0, t: 1, r: 1, x: 0, y: 0, sy: 0, sa: 0, as: 0, ro: 0, tr: 0 }
export const HUMEURS = {
  joie: { h: .95, b: .4, t: 1.12, r: 1.15, sy: .05, sa: -.12, m: 'rire' },
  agace: { h: .28, p: .28, b: .3, r: .85, sa: .3, sy: -.03, ro: .22, m: 'plat', tic: 1 },
  colere: { h: .38, p: .5, b: .3, r: .75, t: 1.08, sa: .55, sy: -.05, ro: .65, tr: .35, m: 'grince', veine: 1 },
  rage: { h: .6, p: .62, b: .2, t: 1.32, r: .5, sa: .7, sy: -.05, ro: 1, tr: 1, m: 'hurle', veine: 1, vapeur: 1 },
  panique: { h: 1, p: -.1, t: 1.42, r: .42, sa: -.4, sy: .09, tr: .6, m: 'hurle', sueur: 1 },
  choc: { h: 1, t: 1.42, r: .4, sa: -.2, sy: .1, m: 'o' },
  triste: { h: .5, p: -.35, sa: -.5, sy: .02, y: -.45, m: 'moue' },
  pleure: { h: .42, p: -.4, b: .35, sa: -.6, sy: .03, m: 'moue', larmes: 1, tr: .25, ro: .25 },
  sadique: { h: .42, p: .34, b: .35, r: .8, sa: .45, sy: -.02, as: .035, m: 'sadique' },
  fou: { h: 1, t: 1.3, r: .5, sa: .2, sy: .07, as: .05, tr: .5, m: 'sadique', louche: 1 },
  doute: { h: .42, b: .3, sa: .1, as: .08, x: .5, m: 'plat' },
  blase: { h: .02, b: .12, sa: 0, sy: -.02, m: 'plat' },
  charme: { h: .3, b: .3, r: 1.15, sa: -.05, as: .08, m: 'sadique' },
  fige: { h: 1, t: 1.2, r: .75, sa: -.15, sy: .1, m: 'sadique' },
  degout: { h: .28, p: -.12, b: .45, sa: .15, sy: -.01, m: 'langue', ro: .75, te: '#8fbf3a' },
  mort: { h: 1, sa: -.3, sy: .03, m: 'langue', croix: 1, ro: .4, te: '#b9c4cf' },
}

export class Visage {
  constructor(p, peau, sourcil) {
    this.p = p; this.g = new G.Group(); this.g.position.set(0, .37, 0); p.bones.tete.add(this.g); this.v = { ...BASE }; this.cible = { ...BASE }; this.nom = null; this.t = Math.random() * 9
    // la peau de la tête rougit à part (le reste du corps garde sa couleur)
    this.peau = peau.clone(); this.c0 = peau.color.clone(); this.c1 = new G.Color('#e0281c'); p.root.traverse(o => { if (o.isMesh && o.material === peau && this.sousTete(o)) o.material = this.peau }); this.peau.side = 2
    const S = M(sourcil, { roughness: .6 }), bar = new G.CapsuleGeometry(.028, .13, 6, 14).rotateZ(PI / 2); this.yeux = []; this.sourcils = []
    for (const s of [-1, 1]) {
      const e = new G.Group(), q = surf(s * .15, .06, -.012); e.position.copy(q); e.rotation.y = s * .3; this.g.add(e)
      const reg = new G.Group(), pu = new G.Group(); pu.add(new G.Mesh(CI, IRIS), new G.Mesh(CP, NOIR)); pu.children[1].position.z = .02; const rf = new G.Mesh(PETITE, REFLET); rf.scale.set(.14, .13, .05); rf.position.set(.17, .22, 1.02); pu.add(rf); reg.add(pu)
      const haut = new G.Mesh(DOME, this.peau), bas = new G.Mesh(DOME, this.peau); haut.rotation.order = bas.rotation.order = 'ZXY'
      if (p.a.e % 5 === 2) for (const [x, r] of [[.62, -.5], [.82, -.9], [.97, -1.25]]) { const c = new G.Mesh(new G.CapsuleGeometry(.05, .3, 4, 8), NOIR); c.position.set(s * x, .08, .62 - x * .3); c.rotation.set(1, 0, s * r); haut.add(c) }
      const cr = new G.Group(); for (const a of [1, -1]) { const b = new G.Mesh(new G.CapsuleGeometry(.022, .17, 6, 12), NOIR); b.rotation.z = a * PI / 4; cr.add(b) } cr.position.copy(surf(s * .15, .06, .03)); cr.visible = false; this.g.add(cr)
      e.add(new G.Mesh(BOULE, BLANC), reg, haut, bas); this.yeux.push({ s, e, reg, pu, haut, bas, cr })
      const b = new G.Mesh(bar, S); this.g.add(b); this.sourcils.push({ s, b })
    }
    this.bouches = {}; this.bm = new G.Group(); this.bm.position.set(0, Y, { 3: .035, 4: .16 }[p.a.x % 8] || .004); this.g.add(this.bm)
    this.vei = new G.Group(); for (let i = 0; i < 4; i++) { const a = new G.Mesh(new G.TorusGeometry(.045, .013, 8, 12, PI / 2), VEINE), k = i * PI / 2; a.position.set(Math.cos(k + PI / 4) * .085, Math.sin(k + PI / 4) * .085, 0); a.rotation.z = k + PI; this.vei.add(a) } this.vei.position.copy(surf(.27, .2, .1)); this.vei.rotation.y = .5; this.vei.visible = false; this.g.add(this.vei)
    this.pt = []; this.jet = 0
  }
  sousTete(o) { for (let q = o; q && q !== this.p.root; q = q.parent) if (/^tete/.test(q.name) && !q.isBone) return true; return false }
  mets(nom, { vite = 9, ...plus } = {}) { const H = HUMEURS[nom]; if (!H) return; this.nom = nom; this.H = { ...H, ...plus }; this.cible = { ...BASE }; for (const k in BASE) if (k in this.H) this.cible[k] = this.H[k]; this.vite = vite; this.c1.set(H.te || '#e0281c'); this.montre(true) }
  enleve() { this.nom = null; this.montre(false); for (const x of this.pt) x.m.removeFromParent(); this.pt = []; this.peau.color.copy(this.c0); this.v = { ...BASE } }
  montre(on) { this.g.visible = on; this.p.neutre(!on) }
  bouche(n) { if (this.bn === n) return; if (this.bn) this.bouches[this.bn].visible = false; if (!this.bouches[n]) { const g = this.bouches[n] = new G.Group(); g.add(...BOUCHES[n]()); this.bm.add(g) } this.bouches[n].visible = true; this.bn = n }
  goutte(mat, x, y, z, vx, vy, vz, s, vie, g) { if (this.pt.length > 40) return; const m = new G.Mesh(PETITE, mat); m.position.set(x, y, z); m.scale.setScalar(.001); this.g.add(m); this.pt.push({ m, vx, vy, vz, s, vie, t: 0, g }) }
  update(dt, parle, ferme) {
    if (!this.nom) return; this.t += dt; const v = this.v, c = this.cible, H = this.H, t = this.t, k = 1 - Math.exp(-dt * this.vite), kr = 1 - Math.exp(-dt * Math.min(this.vite, 3.2))
    for (const n in BASE) v[n] += (c[n] - v[n]) * (n === 'ro' ? kr : k)
    this.peau.color.copy(this.c0).lerp(this.c1, Math.min(1, v.ro * (.72 + Math.sin(t * 9) * .06 * v.ro)))
    const tr = v.tr * .012, dx = Math.sin(t * 61) * tr, dy = Math.cos(t * 73) * tr; this.g.position.set(dx, .37 + dy, 0)
    const tic = H.tic && Math.sin(t * 2.2) > .5 ? Math.abs(Math.sin(t * 38)) * .3 : 0
    this.yeux.forEach(({ s, e, reg, pu, haut, bas, cr }) => {
      const X = !!H.croix; e.visible = !X; cr.visible = X; if (X) return
      const T = v.t * (H.louche ? 1 + s * .12 : 1); e.scale.set(.104 * T, .126 * T, .062 * (1 + (T - 1) * .6))
      const o = ferme ? -.05 : v.h - (s > 0 ? tic : 0), hh = Math.max(-.6, Math.min(.96, -.35 + o * 1.33)), hb = Math.max(-.97, Math.min(hh, -.98 + v.b * 1.1 + (s > 0 ? tic * .8 : 0)))
      haut.rotation.set(-Math.asin(hh), 0, s * v.p); bas.rotation.set(Math.asin(-hb) + PI, 0, s * v.p * .25)
      const lx = v.x + (H.louche ? -s * .35 : Math.sin(t * .9) * .12), ly = v.y + (H.louche ? Math.sin(t * 5 + s) * .3 : 0); reg.rotation.set(-ly * .5, lx * .6, 0)
      const r = v.r * (H.louche ? 1 - s * .35 : 1); pu.scale.set(r, r, 1); pu.position.z = r < 1 ? .15 * (1 - r) : 0
    })
    this.sourcils.forEach(({ s, b }) => { const x = s * .155, y = .215 + v.sy + (v.t - 1) * .1 + s * v.as + dy * 2; b.position.copy(surf(x, Math.min(.3, y), this.p.a.k % 9 === 7 ? .05 : .1)); b.position.y = y; b.rotation.set(0, s * .28, s * v.sa); b.scale.setScalar(1 + v.tr * .15) })
    const ligne = H.m === 'moue' || H.m === 'plat' || H.m === 'langue', ouvert = parle && Math.sin(t * 24) + Math.sin(t * 15.3) * .6 > -.1; this.bouche(parle && ligne ? (ouvert ? 'parle' : H.m) : H.m)
    const jeu = parle && !ligne ? .72 + .34 * Math.abs(Math.sin(t * 17)) : 1 + v.tr * .07 * Math.sin(t * 47); this.bm.scale.set(1 + (1 - jeu) * .25, jeu, 1)
    this.vei.visible = !!H.veine && v.ro > .4; if (this.vei.visible) this.vei.scale.setScalar(1 + .25 * Math.sin(t * 11))
    this.jet -= dt; if (this.jet < 0 && dt) {
      if (H.vapeur && v.ro > .55) { this.jet = .05; for (const s of [-1, 1]) this.goutte(VAPEUR, s * .46, .02, 0, s * (1.5 + Math.random() * .6), .35 + Math.random() * .5, (Math.random() - .5) * .4, .07 + Math.random() * .06, .55, .5) }
      else if (H.larmes) { this.jet = .07; for (const s of [-1, 1]) this.goutte(LARME, s * .2, .02, .36, s * (.5 + Math.random() * .4), .9 + Math.random() * .4, .5, .032, .8, -4.2) }
      else if (H.sueur) { this.jet = .16; const s = Math.random() < .5 ? -1 : 1; this.goutte(LARME, s * .34, .3, .22, s * (.5 + Math.random() * .5), .8 + Math.random() * .5, .3, .03, .6, -3.5) }
    }
    for (const q of [...this.pt]) { q.t += dt; q.vy += q.g * dt; q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt; const u = q.t / q.vie; q.m.scale.setScalar(Math.max(.001, q.s * (q.g > 0 ? Math.sin(Math.min(1, u) * PI) * (1 + u) : u < .15 ? u / .15 : 1 - Math.max(0, u - .7) / .3))); if (u >= 1) { q.m.removeFromParent(); this.pt.splice(this.pt.indexOf(q), 1) } }
  }
}
