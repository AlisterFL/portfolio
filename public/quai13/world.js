// Le monde 3D de la télé : décors, objets Blender, personnages, caméra, animations.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Perso, lights, shoot, ready } from '/quai13/avatar.js'
import { DECORS } from '/quai13/decors.js'
async function glb(u) { const r = await fetch(u + '.gz'); if (!r.ok) throw Error(u); const b = new Uint8Array(await r.arrayBuffer()); return new GLTFLoader().parseAsync(b[0] === 31 && b[1] === 139 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.buffer, '') }
const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a)
let lib = {}; const mats = new Map()
export const loaded = Promise.all([ready, glb('/quai13/models/objets.glb').then(g => { for (const o of [...g.scene.children]) { o.position.set(0, 0, 0); lib[o.name] = o; o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true }) } }), document.fonts?.load('40px Titre').catch(() => {})]).then(maison)
/** Objets fabriqués en code (les autres viennent de Blender). */
function maison() {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), G = THREE, mk = (n, L) => { const g = new G.Group(); g.name = n; for (const [geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, nom] of L) { const m = new G.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; if (nom) m.name = `${n}__${nom}`; g.add(m) } lib[n] = g }
  const txt = (t, col, f = 110) => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); x.font = `${f}px Titre, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(t, 128, 134); const tx = new G.CanvasTexture(cv); tx.colorSpace = G.SRGBColorSpace; return new G.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8 }) }
  const bout = new G.QuadraticBezierCurve3(new G.Vector3(0, 1.1, 0), new G.Vector3(.05, 1.4, 0), new G.Vector3(.34, 1.42, 0))
  mk('bombe', [[new G.SphereGeometry(.55, 40, 28), M('#2a2638', { roughness: .25, metalness: .2 }), 0, .55], [new G.CylinderGeometry(.17, .2, .18, 24), M('#6d6a80'), 0, 1.12], [new G.TubeGeometry(bout, 16, .045, 10), M('#e8cf9a')], [new G.IcosahedronGeometry(.13, 1), M('#ffd23d', { emissive: '#ff7a1a', emissiveIntensity: 2 }), .36, 1.43, 0, 0, 0, 0, 'feu'], [new G.PlaneGeometry(.7, .7), txt('☠', '#ffffff', 150), 0, .57, .57]])
  const st = new G.Shape(); st.moveTo(-.55, 0); st.lineTo(-.55, 1); st.absarc(0, 1, .55, Math.PI, 0, true); st.lineTo(.55, 0); const ex = (s, d, b = .05) => new G.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 24 })
  mk('tombe', [[ex(st, .22), M('#a9adbd'), 0, .1, -.1], [new G.BoxGeometry(1.7, .2, .9), M('#7d8296'), 0, .1, .1], [new G.PlaneGeometry(.95, .95), txt('RIP', '#4a4e63'), 0, .95, .19], [new G.SphereGeometry(.11, 16, 12), M('#ff5f8f'), -.5, .3, .42], [new G.SphereGeometry(.11, 16, 12), M('#ffd23d'), -.28, .28, .48], [new G.SphereGeometry(.09, 16, 12), M('#ffffff'), -.4, .42, .42]])
  const ce = k => { const s = new G.Shape(); [[-.32, 0], [-.55, 1.5], [-.32, 2.1], [.32, 2.1], [.55, 1.5], [.32, 0]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x * k, 1.05 + (y - 1.05) * k)); return s }
  mk('cercueil', [[ex(ce(1), .42), M('#7a4524'), 0, .05, -.2], [ex(ce(.84), .06, .03), M('#9a5c33'), 0, .05, .28], [new G.BoxGeometry(.1, .8, .06), M('#ffc62e', { metalness: .4, roughness: .3 }), 0, 1.35, .4], [new G.BoxGeometry(.46, .1, .06), M('#ffc62e', { metalness: .4, roughness: .3 }), 0, 1.5, .4]])
  const ro = Array.from({ length: 9 }, (_, i) => [new G.CylinderGeometry(.3, .3, 8.6 + (i % 2) * .4, 18), M(i % 2 ? '#a8713f' : '#8f5c30'), 0, .3, (i - 4) * .56, 0, 0, Math.PI / 2])
  mk('radeau', [...ro, ...[-3, 3].map(x => [new G.BoxGeometry(.25, .12, 5.2), M('#e8cf9a'), x, .62, 0]), [new G.CylinderGeometry(.09, .12, 4.6, 14), M('#7a4524'), 0, 2.8, -2.1], [new G.PlaneGeometry(2.6, 1.9), M('#fff4e2', { side: 2 }), 0, 3.6, -1.98], [new G.PlaneGeometry(1.4, 1.4), txt('SOS', '#e0284f', 100), 0, 3.6, -1.96]])
  mk('fiole', [[new G.SphereGeometry(.55, 36, 24), M('#6fd13a', { roughness: .15, emissive: '#2f7a10', emissiveIntensity: .4 }), 0, .55], [new G.CylinderGeometry(.16, .22, .55, 24), M('#a7ec7a', { roughness: .15 }), 0, 1.25], [new G.CylinderGeometry(.19, .16, .24, 20), M('#9a5c33'), 0, 1.6], [new G.PlaneGeometry(.75, .75), txt('☠', '#ffffff', 150), 0, .57, .57]])
  const co = new G.Shape(); co.moveTo(0, -.75); co.bezierCurveTo(-1.5, .25, -.85, 1.15, 0, .5); co.bezierCurveTo(.85, 1.15, 1.5, .25, 0, -.75); mk('coeur', [[new G.ExtrudeGeometry(co, { depth: .3, bevelEnabled: true, bevelSize: .14, bevelThickness: .16, bevelSegments: 8, curveSegments: 28 }), M('#ef2f55', { roughness: .25 }), 0, .85, -.15]])
  mk('marteau', [[new G.CylinderGeometry(.32, .32, 1, 28), M('#7a4524', { roughness: .35 }), 0, 1.25, 0, 0, 0, Math.PI / 2], ...[-.38, .38].map(x => [new G.CylinderGeometry(.35, .35, .1, 28), M('#ffc62e', { metalness: .4, roughness: .3 }), x, 1.25, 0, 0, 0, Math.PI / 2]), [new G.CylinderGeometry(.08, .1, 1.3, 16), M('#9a5c33'), 0, .6], [new G.CylinderGeometry(.5, .56, .14, 32), M('#5a3420'), 0, .02]])
  mk('loupe', [[new G.TorusGeometry(.55, .1, 16, 44), M('#ffc62e', { metalness: .4, roughness: .3 }), 0, 1.4], [new G.CylinderGeometry(.52, .52, .05, 40), M('#bfe9ff', { transparent: true, opacity: .55, roughness: .05 }), 0, 1.4, 0, Math.PI / 2], [new G.CylinderGeometry(.1, .13, .95, 18), M('#3a3648'), 0, .4]])
  mk('scie', [[new G.BoxGeometry(1.7, .5, .06), M('#dfe6ee', { metalness: .5, roughness: .3 }), .35, .6], ...Array.from({ length: 9 }, (_, i) => [new G.ConeGeometry(.095, .18, 4), M('#c3ccd8', { metalness: .5, roughness: .3 }), -.4 + i * .19, .29, 0, Math.PI]), [new G.TorusGeometry(.32, .12, 14, 30), M('#ef4444'), -.8, .62], [new G.SphereGeometry(.09, 14, 10), M('#c8102e'), .9, .42, .05], [new G.SphereGeometry(.06, 14, 10), M('#c8102e'), .6, .55, .05]])
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 768; const x = cv.getContext('2d'); x.fillStyle = '#ffc62e'; x.fillRect(0, 0, 512, 768); x.fillStyle = '#e0284f'; x.fillRect(24, 24, 464, 210); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '92px Titre, sans-serif'; x.fillText('MINUIT', 256, 122); x.fillStyle = '#ffe27a'; x.fillText('PILE !', 256, 210); for (let i = 0; i < 9; i++) { const X = 100 + i % 3 * 156, Y = 330 + Math.floor(i / 3) * 145; x.fillStyle = i === 4 ? '#fff' : '#b9c0d6'; x.beginPath(); x.arc(X, Y, 62, 0, 7); x.fill(); x.fillStyle = i === 4 ? '#e0284f' : '#e6eaf5'; x.font = '78px Titre, sans-serif'; x.fillText(i === 4 ? '★' : '?', X, Y + 28) } const tx = new G.CanvasTexture(cv); tx.colorSpace = G.SRGBColorSpace; const face = new G.MeshStandardMaterial({ map: tx, roughness: .5 }); mk('ticket', [[new G.BoxGeometry(1.42, 2.1, .06), M('#fff6e3'), 0, 1.05], [new G.PlaneGeometry(1.34, 2.02), face, 0, 1.05, .035], [new G.PlaneGeometry(1.34, 2.02), face, 0, 1.05, -.035, 0, Math.PI]]) }
  const V3 = G.CapsuleGeometry; mk('main', [[new G.SphereGeometry(.75, 28, 14), M('#6b4428'), 0, -.32], [new V3(.2, .8, 6, 16), M('#7fc95a'), 0, .65], [new G.SphereGeometry(.34, 24, 18), M('#7fc95a'), 0, 1.25], ...[[-.3, 1.62, .35], [-.1, 1.78, .1], [.12, 1.78, -.1], [.32, 1.6, -.35]].map(([x, y, z]) => [new V3(.085, .38, 6, 12), M('#8fd96a'), x, y, 0, 0, 0, z]), [new V3(.09, .28, 6, 12), M('#8fd96a'), .46, 1.2, 0, 0, 0, -1]])
  const ca = new G.Shape(); ca.moveTo(-.6, 0); ca.lineTo(.6, 0); ca.lineTo(.6, 1.7); ca.lineTo(-.6, 1.7); mk('carte', [[ex(ca, .04, .07), M('#ffffff'), -.25, .1, -.1, 0, 0, .16], [ex(ca, .04, .07), M('#1d1a28', { roughness: .4 }), .2, .1, .06, 0, 0, -.12], [new G.PlaneGeometry(1.1, 1.1), txt('?!', '#ffffff', 150), .3, .93, .2, 0, 0, -.12]])
}
const tint = (m, c) => { const k = m.name + c; if (!mats.has(k)) { const n = m.clone(); n.color.set(c); mats.set(k, n) } return mats.get(k) }
/** Copie d'un modèle. o : { c1, c2 } pour les couleurs. */
export function prop(name, { c1, c2 } = {}) {
  if (!lib[name]) throw Error('Modèle inconnu : ' + name)
  const o = lib[name].clone(true); o.part = n => o.getObjectByName(`${name}__${n}`)
  if (c1 || c2) o.traverse(m => { if (m.isMesh) { if (c1 && m.material.name === 'C1') m.material = tint(m.material, c1); if (c2 && m.material.name === 'C2') m.material = tint(m.material, c2) } })
  return o
}
const thumbs = new Map()
/** Photo d'un objet 3D (icônes, téléphones). */
export function thumb(name, o = {}, size = 220) {
  const k = name + JSON.stringify(o) + size
  if (!thumbs.has(k)) { const g = new THREE.Group(), p = prop(name, o); const b = new THREE.Box3().setFromObject(p), s = b.getSize(new V()), c = b.getCenter(new V()); p.position.sub(c); g.add(p); g.scale.setScalar(1.75 / Math.max(s.x * .95 + s.z * .3, s.y, s.z * .9)); g.rotation.set(o.rx ?? .28, o.ry ?? -.5, 0); thumbs.set(k, shoot(g, size, size, [0, 0, 5], [0, 0, 0])) }
  return thumbs.get(k)
}
const EASE = { io: t => t * t * (3 - 2 * t), in: t => t * t, out: t => 1 - (1 - t) ** 2, lin: t => t, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, bounce: t => { const n = 7.5625, d = 2.75; return t < 1 / d ? n * t * t : t < 2 / d ? n * (t -= 1.5 / d) * t + .75 : t < 2.5 / d ? n * (t -= 2.25 / d) * t + .9375 : n * (t -= 2.625 / d) * t + .984375 } }
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o })
function gradient(a, b, c = b) { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; const g = cv.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, a); l.addColorStop(.55, b); l.addColorStop(1, c); g.fillStyle = l; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t }

export class World {
  Box = THREE.Box3
  Boite = THREE.BoxGeometry
  Boule = THREE.SphereGeometry
  Rond = THREE.CircleGeometry
  Toile = THREE.CanvasTexture
  Mat = THREE.MeshStandardMaterial
  Uni = THREE.MeshBasicMaterial
  Tube = THREE.CylinderGeometry
  V3 = THREE.Vector3
  thumb = thumb
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.setPixelRatio(1); r.setSize(1920, 1080, false)
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.autoClear = false
    this.scene = new THREE.Scene(); this.lamp = lights(this.scene, r); this.root = new THREE.Group(); this.scene.add(this.root)
    this.cam = new THREE.PerspectiveCamera(35, 16 / 9, .1, 300); this.at = new V(); this.ticks = new Set(); this.tweens = new Set(); this.labels = new Set(); this.persos = new Set(); this.shake = 0
    // barre des joueurs : scène à part, en pixels
    this.bar = new THREE.Scene(); const bl = lights(this.bar, r, { shadow: 512 }); bl.sun.castShadow = false; this.barCam = new THREE.OrthographicCamera(0, 1920, 1080, 0, -2000, 2000); this.team = new Map(); this.barY = -260; this.barGoal = -260
    let last = performance.now(), busy = false; const frame = () => { const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); if (busy || n - last < 7) return; busy = true; last = n; try { this.update(dt) } finally { busy = false } }
    const raf = () => { frame(); requestAnimationFrame(raf) }; raf(); setInterval(() => { if (performance.now() - last > 90) frame() }, 100)
    this.env('parc'); this.view([0, 4, 13], [0, 1.6, 0])
  }
  update(dt) {
    this.time = (this.time || 0) + dt
    for (const t of [...this.tweens]) { t.t += dt * 1000; if (t.t < 0) continue; const k = Math.min(1, t.t / t.ms); t.fn(EASE[t.e](k), k); if (k >= 1) { this.tweens.delete(t); t.ok() } }
    for (const f of [...this.ticks]) f(dt, this.time)
    for (const p of this.persos) p.update(dt)
    const c = this.cam; if (this.shake > .001) { this.shake *= Math.exp(-5 * dt) } else this.shake = 0
    c.position.copy(this.pos); c.position.x += rnd(-1, 1) * this.shake; c.position.y += rnd(-1, 1) * this.shake; c.lookAt(this.at); if (this.roll) c.rotateZ(this.roll); c.updateMatrixWorld()
    for (const l of this.labels) { const [X, Y] = this.ecran(l); l.el.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)` }
    this.barY += (this.barGoal - this.barY) * Math.min(1, dt * 7)
    for (const m of this.team.values()) { m.p.position.y = this.barY; m.p.update(dt) }
    this.r.clear(); this.r.render(this.scene, c); if (this.barY > -240 && this.team.size) { this.r.clearDepth(); this.r.render(this.bar, this.barCam) }
  }
  /** Position à l'écran d'une étiquette (les bulles restent entre la question et le bas). */
  ecran(l) { const v = this._v ||= new V(); l.o.getWorldPosition(v); v.y += l.dy; v.project(this.cam); let X = (v.x + 1) * 960 + (l.dx || 0), Y = (1 - v.y) * 540; if (l.box) { const [bw, bh] = l.box; X = Math.max(bw / 2 + 24, Math.min(1896 - bw / 2, X)); if (l.bas) return [X, Math.min(Y + bh, l.max)]; Y = Math.max(bh + (this.haut || 158), Math.min(860, Y)) } return [X, Y] }
  /** Place qui reste au-dessus d'une bulle (négatif : elle toucherait la question). */
  libre(l) { const b = l.box; l.box = null; const Y = this.ecran(l)[1]; l.box = b; return Y - b[1] - (this.haut || 158) }
  // ---------- outils ----------
  /** fn(k) de 0 à 1 pendant ms. */
  anim(ms, fn, e = 'io', delay = 0) { return new Promise(ok => this.tweens.add({ ms, fn, e, t: -delay, ok })) }
  /** Déplace un objet : to = { x, y, z, rx, ry, rz, s, arc }. arc = hauteur du saut. */
  to(o, to, ms = 500, e = 'io', delay = 0) {
    let f = null
    return this.anim(ms, k => {
      f ||= { x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x }
      const m = n => n in to ? f[n] + (to[n] - f[n]) * k : f[n]
      if ('x' in to || 'y' in to || 'z' in to || to.arc) o.position.set(m('x'), m('y') + (to.arc ? Math.sin(Math.min(1, k) * Math.PI) * to.arc : 0), m('z'))
      if ('rx' in to) o.rotation.x = m('rx'); if ('ry' in to) o.rotation.y = m('ry'); if ('rz' in to) o.rotation.z = m('rz'); if ('s' in to) o.scale.setScalar(Math.max(.0001, m('s')))
    }, e, delay)
  }
  /** Caméra. Un nouveau mouvement annule le précédent. roulis = image penchée (radians). */
  view(pos, at, ms = 0, fov = 35, { roulis = 0, e = 'io' } = {}) {
    const P = new V(...pos), A = new V(...at), id = this.vue = (this.vue || 0) + 1; this.fov = fov
    if (!ms) { this.roll = roulis; this.pos = P; this.at = A; const c = this.cam; c.fov = fov; c.updateProjectionMatrix(); c.position.copy(P); c.lookAt(A); if (roulis) c.rotateZ(roulis); c.updateMatrixWorld(); return Promise.resolve() }
    const p = this.pos.clone(), a = this.at.clone(), f = this.cam.fov, r = this.roll || 0; this.pos = p.clone(); this.at = a.clone(); return this.anim(ms, k => { if (id !== this.vue) return; this.roll = r + (roulis - r) * k; this.pos.lerpVectors(p, P, k); this.at.lerpVectors(a, A, k); this.cam.fov = f + (fov - f) * k; this.cam.updateProjectionMatrix() }, e)
  }
  /** Milieu du visage d'un personnage, d'un animal ou d'un objet, et sa taille. */
  tete(o) { const v = new V(), s = o.getWorldScale(new V()).y; if (o.bones) { v.set(0, .37, 0).applyMatrix4(o.bones.tete.matrixWorld); return [v, s] } const b = new THREE.Box3().setFromObject(o), h = b.max.y - b.min.y; if (b.isEmpty()) return [o.getWorldPosition(v), 1]; b.getCenter(v); v.y = b.max.y - h * .33; return [v, Math.max(.6, h / 1.7)] }
  /** Gros plan : d = distance (en tailles de tête), cote = angle autour du personnage, haut = hauteur de la caméra, pousse = lent zoom avant. */
  gros(o, { d = 3.1, cote = 0, haut = .1, ms = 0, roulis = 0, pousse = 5000, bas = .3, fov = 35 } = {}) {
    o.updateWorldMatrix(true, true); const [v, s] = this.tete(o), a = Math.max(-.95, Math.min(.95, (o.bones ? o.rotation.y : 0) * .8)) + cote, P = k => [v.x + Math.sin(a) * d * s * k, v.y + (haut - bas * k) * s, v.z + Math.cos(a) * d * s * k], A = k => [v.x, v.y - bas * s * k, v.z]
    const fin = this.view(P(1), A(1), ms, fov, { roulis }), id = this.vue; if (pousse) fin.then(() => { if (id === this.vue) this.view(P(.8), A(.8), pousse, fov, { roulis: roulis * 1.4, e: 'lin' }) }); return fin
  }
  place(o, { x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0, parent } = {}) { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, ry, rz); (parent || this.root).add(o); return o }
  add(name, o = {}) { return this.place(prop(name, o), o) }
  mesh(geo, color, o = {}) { const m = new THREE.Mesh(geo, color.isMaterial ? color : std(color, o.m)); m.castShadow = o.cast ?? true; m.receiveShadow = true; return this.place(m, o) }
  group(o = {}) { return this.place(new THREE.Group(), o) }
  perso(a, o = {}) { const p = new Perso(a); this.place(p, o); this.persos.add(p); if (o.play) p.play(o.play); if (o.v) p.visage(o.v); return p }
  /** Animal vivant : a.mode = 'idle' | 'walk' | 'dance'. */
  animal(name, o = {}) {
    const a = this.add(name, o), P = n => a.part(n), q = rnd(0, 9), L = [0, 1, 2, 3].map(i => P('p' + i)), body = a, base = { y: o.y || 0 }; a.mode = 'idle'; let hop = 0
    const T = P('tete'), Q = P('queue'), G = P('aG'), D = P('aD'), M = P('machoire') || P('bouche'), m0 = M?.position.y
    this.tick((d, t0) => { const t = t0 + q, w = a.mode === 'walk', dn = a.mode === 'dance', s = Math.sin(t * (w ? 13 : 7))
      L.forEach((l, i) => { if (l) l.rotation.x = w ? Math.sin(t * 13 + (i === 1 || i === 2 ? Math.PI : 0)) * .6 : dn ? s * .3 * (i % 2 ? 1 : -1) : 0 })
      if (T) { T.rotation.z = dn ? s * .22 : Math.sin(t * 1.3) * .06; T.rotation.y = w ? 0 : Math.sin(t * .7) * .28 } if (Q) Q.rotation.y = Math.sin(t * 3) * .4
      if (G) G.rotation.z = dn || a.fly ? .5 + Math.sin(t * 14) * .7 : .06 + Math.sin(t * 2) * .06; if (D) D.rotation.z = -(dn || a.fly ? .5 + Math.sin(t * 14) * .7 : .06 + Math.sin(t * 2) * .06)
      if (M) { const k = a.open ?? (Math.sin(t * .9) > .93 ? 1 : 0); if (name === 'dino') M.rotation.x = k * .45; else M.scale.setScalar(k ? 1 : .001) }
      const h = w ? Math.abs(s) * .07 : dn ? Math.abs(s) * .22 : 0; for (const c of a.children) { c.userData.y ??= c.position.y } hop = h; if (!a.free) a.position.y = (a.y0 ?? base.y) + hop * a.scale.x; if (!w) a.rotation.z = (a.rz0 || 0) + (dn ? s * .1 : 0) })
    return a
  }
  block(x, H, c, z = 0) { const g = this.group({ x, z }); const b = this.mesh(new THREE.CylinderGeometry(1.05, 1.12, H, 48), c, { y: H / 2, parent: g, m: { roughness: .45 } }); this.mesh(new THREE.CylinderGeometry(1.12, 1.12, .12, 48), '#ffffff', { y: H - .05, parent: g }); return g }
  remove(o) { o.removeFromParent(); this.persos.delete(o); for (const l of [...this.labels]) if (l.o === o) { l.el.remove(); this.labels.delete(l) } }
  tick(f) { this.ticks.add(f); return () => this.ticks.delete(f) }
  label(o, el, dy = 2) { this.labels.add({ o, el, dy }); return el }
  unlabel(el) { for (const l of this.labels) if (l.el === el) this.labels.delete(l); el.remove() }
  clear() { this.root.clear(); this.persos.clear(); this.ticks.clear(); this.labels.forEach(l => l.el.remove()); this.labels.clear(); for (const t of this.tweens) t.ok(); this.tweens.clear(); this.shake = 0 }
  // ---------- barre des joueurs ----------
  setTeam(players) {
    const n = players.length, gap = Math.min(150, 1800 / Math.max(1, n)), k = Math.min(66, gap * .56); this.gap = gap; const ids = new Set(players.map(p => p.id))
    for (const [id, m] of this.team) if (!ids.has(id)) { this.bar.remove(m.p); this.team.delete(id) }
    players.forEach((p, i) => { let m = this.team.get(p.id); const key = JSON.stringify(p.avatar); if (m && m.key !== key) { this.bar.remove(m.p); m = null } if (!m) { m = { p: new Perso(p.avatar, { shadow: false }), key }; this.team.set(p.id, m); this.bar.add(m.p) } m.p.position.x = 960 + (i - (n - 1) / 2) * gap; m.p.scale.setScalar(k); m.p.rotation.set(.1, 0, 0); m.p.visible = p.on })
  }
  react(id, pose, sec, mouth) { const p = this.team.get(id)?.p; if (p) { p.play(pose, sec); if (mouth) p.mouth(mouth); const L = { cheer: ['joie', 'charme'], sad: ['triste', 'pleure', 'colere', 'rage', 'choc'] }[pose]; if (L && sec > 1) p.visage(L[Math.random() * L.length | 0], sec) } }
  // ---------- décors ----------
  sky(a, b, c, fog = [40, 120]) { this.scene.background = gradient(a, b, c); this.scene.fog = fog ? new THREE.Fog(b, ...fog) : null }
  light({ sun = '#fff0d8', si = 2.5, hemi = '#e6f3ff', gi = '#c9b59a', hi = .9, pos = [-6, 12, 9], env = .5, size = 14 } = {}) { const l = this.lamp; l.sun.color.set(sun); l.sun.intensity = si; l.sun.position.set(...pos); l.hemi.color.set(hemi); l.hemi.groundColor.set(gi); l.hemi.intensity = hi; this.scene.environmentIntensity = env; const c = l.sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.updateProjectionMatrix() }
  ground(c, r = 120) { return this.mesh(new THREE.CircleGeometry(r, 64), c, { rx: -Math.PI / 2, cast: false }) }
  clouds(n = 7, y = [9, 15], z = -28) { for (let i = 0; i < n; i++) { const o = this.add('nuage', { x: rnd(-34, 34), y: rnd(...y), z: z + rnd(-6, 4), s: rnd(1.4, 3) }); o.traverse(m => { m.castShadow = false }); const v = rnd(.15, .4); this.tick(dt => { o.position.x += v * dt; if (o.position.x > 40) o.position.x = -40 }) } }
  scatter(list, n, f) { for (let i = 0; i < n; i++) { const [name, o] = list[i % list.length], q = f(i); if (q) this.add(name, { ry: rnd(0, 6), ...o, ...q }) } }
  env(name, o = {}) {
    this.clear(); this.light(); this.name = name; if (DECORS[name]) return DECORS[name](this, o)
    const G = THREE, hills = (c, z, n = 7, h = 7) => { for (let i = 0; i < n; i++) this.mesh(new G.SphereGeometry(1, 40, 24), c[i % c.length], { x: (i - (n - 1) / 2) * 13 + rnd(-2, 2), y: -1, z: z + rnd(-3, 3), cast: false }).scale.set(rnd(10, 14), rnd(h * .6, h), 8) }
    if (name === 'parc') {
      this.sky('#3f9df0', '#a9e0ff', '#e3f7ff', [45, 130]); this.ground('#77cf55'); hills(['#6cc64d', '#82d65c', '#5cb845'], -30); this.clouds()
      this.scatter([['arbre', { c1: '#4fb548' }], ['arbre', { c1: '#7bcf4a' }], ['sapin', { c1: '#2f9e5c' }], ['arbre', { c1: '#ff9ec4' }]], 22, i => { const s = i % 2 ? 1 : -1; return { x: s * rnd(9.5, 24), z: rnd(-19, -4), s: rnd(1.1, 2) } })
      this.scatter([['buisson', { c1: '#5fc04c' }], ['buisson', { c1: '#8ed85c' }]], 12, i => ({ x: (i % 2 ? 1 : -1) * rnd(7, 15), z: rnd(-9, 0), s: rnd(.8, 1.4) }))
      this.scatter([['fleur', { c1: '#ff6fae' }], ['fleur', { c1: '#ffffff' }], ['fleur', { c1: '#9a5cf0' }], ['fleur', { c1: '#ff8a2a' }]], 40, () => ({ x: rnd(-13, 13), z: rnd(-8, 5.5), s: rnd(.7, 1.1), ry: 0 }))
    } else if (name === 'plage') {
      this.sky('#2f9ff2', '#9be1ff', '#fdf3d0', [60, 170]); this.light({ sun: '#fff0c9', si: 2.8, hi: 1 }); this.ground('#f3d9a0')
      const g = new G.PlaneGeometry(140, 50, 70, 26); g.rotateX(-Math.PI / 2); const sea = this.mesh(g, new G.MeshStandardMaterial({ color: '#2fbfe0', roughness: .18, metalness: .05, transparent: true, opacity: .93, flatShading: true }), { y: .12, z: -33, cast: false }); const P = g.attributes.position, b = P.array.slice()
      this.tick((dt, t) => { for (let i = 0; i < P.count; i++) P.array[i * 3 + 1] = Math.sin(b[i * 3] * .5 + t * 1.3) * .16 + Math.cos(b[i * 3 + 2] * .7 + t) * .16; P.needsUpdate = true; sea.position.z = -33 + Math.sin(t * .7) * .5 }); this.clouds(6, [9, 14], -40)
      hills(['#5cbf6a', '#79cf73'], -62, 4, 7)
    } else if (name === 'plateau') {
      this.sky('#2b1767', '#4a2796', '#2b1767', null); this.light({ sun: '#fff2dd', si: 2.3, hemi: '#d9c9ff', gi: '#6a4bc0', hi: .9, pos: [-5, 11, 10] }); this.mesh(new G.CircleGeometry(40, 64), '#4b2a9c', { rx: -Math.PI / 2, cast: false, m: { roughness: .35 } })
      ;[[6.4, '#ffc62e', .12], [6.1, '#ff5f8f', .2], [5.2, '#fff4e2', .28]].forEach(([r, c, y]) => this.mesh(new G.CylinderGeometry(r, r + .08, .14, 72), c, { y: y - .07, z: -.5, m: { roughness: .4 } }))
      const w = 46, cg = new G.PlaneGeometry(w, 14, 260, 1), q = cg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getX(i) * 3.4) * .32 - Math.abs(q.getX(i)) * -.12); cg.computeVertexNormals(); this.mesh(cg, new G.MeshStandardMaterial({ color: '#d92f5f', roughness: .75, side: 2 }), { y: 6, z: -8.5, cast: false })
      const bulb = new G.SphereGeometry(.17, 16, 12), on = new G.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd46b', emissiveIntensity: 1.8 }), off = on.clone(); this.mesh(new G.TorusGeometry(7.2, .45, 20, 80, Math.PI), '#ffb52e', { z: -5.6, y: .2, m: { roughness: .35, metalness: .3 } }); for (let i = 0; i <= 24; i++) { const a = Math.PI * i / 24; this.mesh(bulb, i % 2 ? on : off, { x: Math.cos(a) * 7.2, y: .2 + Math.sin(a) * 7.2, z: -5.1, cast: false }) } this.tick((d, t) => { const k = Math.floor(t * 2.5) % 2; on.emissiveIntensity = k ? 2 : .3; off.emissiveIntensity = k ? .3 : 2 })
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const cone = this.mesh(new G.ConeGeometry(2.2, 13, 32, 1, true), new G.MeshBasicMaterial({ color: ['#ffe9a8', '#ff9ed0'][i], transparent: true, opacity: .1, depthWrite: false, side: 2, blending: G.AdditiveBlending }), { x: s * (8 + i * 2.5), y: 5.5, z: -4 - i, cast: false }); this.tick((d, t) => { cone.rotation.z = s * -.35 + Math.sin(t * .8 + i * 2 + s) * .25 }) }
    } else if (name === 'salle') { // salle à manger du réveillon : cheminée, sapin, neige aux fenêtres, longue table
      this.sky('#2a0c20', '#5a1a38', '#2a0c20', null); this.light({ sun: '#ffdcae', si: 2, hemi: '#ffe6cf', gi: '#7a3550', hi: .85, pos: [-5, 10, 10], size: 11 }); this.room('#8c2f4f', '#8a5230', { w: 19, h: 8.4, d: 9, stripes: '#9c3a5b' }); this.mesh(new G.BoxGeometry(12.5, .04, 5.6), '#c9414f', { y: .02, z: .9, cast: false }); this.mesh(new G.BoxGeometry(11.7, .05, 4.9), '#f0d9b0', { y: .025, z: .9, cast: false })
      const c = this.group({ x: 0, z: -4 }); for (const x of [-1.75, 1.75]) this.mesh(new G.BoxGeometry(.8, 3.3, 1), '#c98d6a', { x, y: 1.65, parent: c }); this.mesh(new G.BoxGeometry(4.3, 1.1, 1), '#c98d6a', { y: 3.3, parent: c }); this.mesh(new G.BoxGeometry(4.9, .28, 1.3), '#6b3c22', { y: 3.95, parent: c }); this.mesh(new G.BoxGeometry(3, 3, .2), '#2a1418', { y: 1.4, z: -.3, parent: c }); this.mesh(new G.BoxGeometry(2.6, 4.2, .8), '#b87c5c', { y: 6.1, parent: c })
      const feu = ['#ff7a1f', '#ffb52e', '#fff0a0'].flatMap((k, i) => [0, 1, 2].map(n => this.mesh(new G.ConeGeometry(.42 - i * .1, 1.5 - i * .35, 14), new G.MeshBasicMaterial({ color: k }), { x: (n - 1) * .62, y: .6, z: .1 + i * .12, parent: c, cast: false }))); this.tick((d, t) => feu.forEach((f, i) => { const k = .85 + Math.sin(t * 9 + i * 2.1) * .2 + Math.sin(t * 17 + i) * .1; f.scale.set(1, k, 1); f.position.y = .55 * k + .1 })); const lu = new G.PointLight('#ff9a4a', 14, 9); lu.position.set(0, 1.3, -2.6); this.root.add(lu); this.tick((d, t) => { lu.intensity = 13 + Math.sin(t * 11) * 3 + Math.sin(t * 23) * 2 })
      for (let i = 0; i < 4; i++) { const b = this.mesh(new G.CapsuleGeometry(.17, .42, 4, 12), ['#d3173f', '#2f9e6a', '#ffc62e', '#fff'][i], { x: -1.5 + i, y: 3.45, z: .72, parent: c }); this.tick((d, t) => { b.rotation.z = Math.sin(t * 1.6 + i) * .09 }) }
      const s = this.add('sapin', { x: 7, z: -2.9, s: 1.75, c1: '#2f8f5c' }); void s; for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .95 + i * .2, m = new G.MeshStandardMaterial({ color: ['#ffc62e', '#ff5f7a', '#6fd0ff'][i % 3], emissive: ['#ffc62e', '#ff5f7a', '#6fd0ff'][i % 3] }); const r = 1.5 * (1 - (y - .8) / 4.2); this.mesh(new G.SphereGeometry(.13, 14, 10), m, { x: 7 + Math.cos(a) * r, y, z: -2.9 + Math.sin(a) * r, cast: false }); this.tick((d, t) => { m.emissiveIntensity = .25 + .75 * (Math.sin(t * 3 + i * 1.7) > 0) }) }
      for (const x of [-5.6, 4.1]) { this.mesh(new G.BoxGeometry(2, 2.3, .1), '#14204f', { x, y: 4.6, z: -4.36, cast: false }); for (const [w, h, dx, dy] of [[2.3, .18, 0, 1.2], [2.3, .18, 0, -1.2], [.18, 2.4, 1.05, 0], [.18, 2.4, -1.05, 0], [.1, 2.3, 0, 0], [2, .1, 0, 0]]) this.mesh(new G.BoxGeometry(w, h, .16), '#fff3e0', { x: x + dx, y: 4.6 + dy, z: -4.28, cast: false }); for (let i = 0; i < 12; i++) { const f = this.mesh(new G.SphereGeometry(.045, 8, 6), new G.MeshBasicMaterial({ color: '#fff' }), { x: x + rnd(-.9, .9), y: rnd(3.5, 5.6), z: -4.27, cast: false }), v = rnd(.25, .55); this.tick(d => { f.position.y -= v * d; if (f.position.y < 3.5) f.position.y = 5.65 }) } }
      for (let i = 0; i < 21; i++) { const u = i / 20 * 2 - 1, m = new G.MeshStandardMaterial({ color: '#fff0c0', emissive: ['#ffd46b', '#ff7a8a', '#7fe0c0'][i % 3] }); this.mesh(new G.SphereGeometry(.12, 12, 10), m, { x: u * 9, y: 7.2 - (1 - (Math.abs(u) * 3 % 1 * 2 - 1) ** 2) * .5, z: -4.1, cast: false }); this.tick((d, t) => { m.emissiveIntensity = Math.floor(t * 2 + i) % 3 ? .4 : 1.7 }) }
      const T = this.add('table', { z: 1.1 }); T.scale.set(2.65, 1.12, 1.25); for (const [n, x, s] of [['lampe', -4.9, .7], ['salade', -2.4, .5], ['gateau', .5, .6], ['fromage', 2.9, .8], ['lampe', 5.2, .7]]) this.add(n, { x, y: 1.14, z: 1.75, s })
    } else if (name === 'cuisine') { // la cuisine, avec le four au milieu
      this.sky('#123c44', '#1f6a70', '#123c44', null); this.light({ sun: '#fff0d4', si: 2, hemi: '#f1fff9', gi: '#6a8a80', hi: .85, pos: [-5, 10, 9], size: 10 }); this.room('#5fb3a6', '#e6d3b4', { w: 17, h: 8, d: 8, stripes: '#6fc0b3' }); this.add('frigo', { x: -6.6, z: -2.8, s: 1.8, c1: '#e0486a' }); this.add('sapin', { x: 6.9, z: -2.8, s: 1.1, c1: '#2f8f5c' })
      for (const x of [-3.7, 3.7]) { this.mesh(new G.BoxGeometry(3.6, 1.35, 1.3), '#fff3e0', { x, y: .68, z: -3.1 }); this.mesh(new G.BoxGeometry(3.8, .16, 1.5), '#a8643a', { x, y: 1.42, z: -3.1 }) } this.add('casserole', { x: -3, y: 1.5, z: -3, s: 1.2 }); this.add('lampe', { x: 4.2, y: 1.5, z: -3, s: 1.1 }); this.add('fenetre', { x: -4, y: 4.8, z: -3.9, s: 1.5 }); this.add('fenetre', { x: 4, y: 4.8, z: -3.9, s: 1.5 })
    } else if (name === 'espace') {
      this.sky('#0b0f33', '#2a2570', '#5a3d9e', null); this.light({ sun: '#fff6e8', si: 2.8, hemi: '#a9b4ff', gi: '#5b4a9c', hi: .7 }); this.ground('#b8b3cf')
      const n = 900, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = rnd(0, Math.PI), v = rnd(.03, 1.4); a.set([Math.cos(u) * 120 * Math.cos(v), Math.sin(v) * 110, -Math.sin(u) * 120], i * 3) } const pg = new G.BufferGeometry(); pg.setAttribute('position', new G.BufferAttribute(a, 3)); this.root.add(new G.Points(pg, new G.PointsMaterial({ color: '#fff', size: .55, fog: false })))
      for (let i = 0; i < 18; i++) { const r = rnd(.4, 1.8), x = rnd(-18, 18), z = rnd(-20, 2); if (Math.abs(x) < 4 && z > -5) continue; this.mesh(new G.TorusGeometry(r, r * .22, 12, 36), '#a8a2c4', { x, z, y: 0, rx: Math.PI / 2 }).scale.z = .5 }
      const pl = this.mesh(new G.SphereGeometry(5, 48, 32), '#ff9a4a', { x: 17, y: 16, z: -45, cast: false }); this.mesh(new G.TorusGeometry(7.6, .7, 12, 80), '#ffd99a', { x: 17, y: 16, z: -45, rx: 1.25, ry: .3, cast: false }).scale.z = .15; this.mesh(new G.SphereGeometry(3, 40, 24), '#4aa8f0', { x: -22, y: 13, z: -50, cast: false })
    } else if (name === 'mare') {
      this.sky('#56b4f2', '#c5efff', '#f3ffe6', [40, 120]); hills(['#6cc64d', '#82d65c'], -30); this.clouds(5); this.ground('#77cf55'); this.mesh(new G.CylinderGeometry(9.5, 9.5, .1, 72), new G.MeshStandardMaterial({ color: '#3bb7d8', roughness: .12 }), { y: .02, z: -1, cast: false }).scale.z = .62
      this.scatter([['buisson', { c1: '#4fb548' }], ['rocher', {}], ['arbre', { c1: '#5cbf4d' }]], 26, i => { const a = i / 26 * 6.28; if (Math.sin(a) > .25) return; return { x: Math.cos(a) * rnd(10.4, 13), z: -1 + Math.sin(a) * rnd(6.6, 10), s: rnd(.8, 1.3) } })
    } else if (name === 'piece') { this.sky('#ffe7c4', '#ffd9a8', '#ffc98a', null); this.light({ sun: '#ffe9c9', si: 2.2, hemi: '#fff4e4', gi: '#c99a70', hi: 1, pos: [-5, 9, 10], size: 9 }) }
  }
  /** Pièce intérieure pour les petites scènes. */
  room(wall, floor, { w = 11, h = 5.2, d = 6, stripes } = {}) {
    this.mesh(new THREE.BoxGeometry(w, .3, d), floor, { y: -.15, z: 0 }); this.mesh(new THREE.BoxGeometry(w, h, .25), wall, { y: h / 2, z: -d / 2 - .12 }); for (const s of [-1, 1]) this.mesh(new THREE.BoxGeometry(.25, h, d), wall, { x: s * (w / 2 + .12), y: h / 2, cast: false })
    if (stripes) for (let i = 0; i < w / .9 - 1; i++) this.mesh(new THREE.BoxGeometry(.42, h, .02), stripes, { x: -w / 2 + .7 + i * .9, y: h / 2, z: -d / 2 + .015, cast: false })
    this.mesh(new THREE.BoxGeometry(w, .28, .08), '#ffffff', { y: .14, z: -d / 2 + .05 })
  }
}
