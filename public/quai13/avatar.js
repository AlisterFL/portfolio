// Personnages 3D (modèles : blender/personnages.py). Utilisé par la télé et par les téléphones.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { Visage, HUMEURS } from '/quai13/visage.js'
async function glb(u) { const r = await fetch(u + '.gz'); if (!r.ok) throw Error(u); const b = new Uint8Array(await r.arrayBuffer()); return new GLTFLoader().parseAsync(b[0] === 31 && b[1] === 139 ? await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b.buffer, '') }

export const COLORS = ['#ef4444', '#ff8a2a', '#ffc629', '#5cc948', '#16b8a6', '#3b9cf5', '#4f5fe8', '#9a5cf0', '#ff6fae', '#8d5a3b', '#f4efe6', '#3a3f55']
export const SKINS = ['#ffd9bd', '#f7c29b', '#e5a273', '#c47f50', '#8f5534', '#5d3826']
export const HAIRS = ['#2a1c18', '#5a3422', '#8a5230', '#c98a3f', '#f3cf73', '#c4502a', '#b9b6c0', '#f5f2ee', '#ff7eb6', '#4aa8f0']
// c tenue, s peau, l couleur cheveux, k coiffure, e yeux, m bouche, h chapeau, x accessoire, o habit
export const PARTS = { c: COLORS.length, s: SKINS.length, l: HAIRS.length, k: 9, e: 5, m: 5, h: 11, x: 8, o: 3 }
export const randomAvatar = () => { const o = {}; for (const k in PARTS) o[k] = Math.floor(Math.random() * PARTS[k]); o.s = Math.floor(Math.random() ** 1.6 * 5); if (o.l > 6 && Math.random() < .7) o.l = Math.floor(Math.random() * 6); if (Math.random() < .35) o.h = 0; if (Math.random() < .4) o.x = 0; return o }

let gltf = null
const V = THREE.Vector3, Q = THREE.Quaternion, clamp = THREE.MathUtils.clamp
export const ready = glb('/quai13/models/perso.glb').then(g => { gltf = g; g.scene.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true }) })
const mats = new Map()
function material(src, color) {
  const key = src.name + (color || ''); if (mats.has(key)) return mats.get(key)
  const m = src.clone(); if (color) m.color.set(color)
  if (src.name === 'Joue') { m.depthWrite = false; m.transparent = true }
  mats.set(key, m); return m
}
const E = new THREE.Euler(), TMP = new Q(), TMP2 = new Q()

/** Poses : rotations en degrés dans le repère du personnage (x = bascule avant, y = tourne, z = penche). t en secondes. */
const s = Math.sin
export const POSES = {
  tire: t => ({ bassin: [-20, 0, 0], buste: [-8 + s(t * 7) * 5, 0, 0], tete: [16, 0, s(t * 7) * 4], brasG: [-62 + s(t * 7) * 7, 0, -12], brasD: [-62 + s(t * 7) * 7, 0, 12], avantG: [-12, 0, 0], avantD: [-12, 0, 0], cuisseG: [-26, 0, 0], cuisseD: [14, 0, 0], tibiaG: [16, 0, 0], tibiaD: [18, 0, 0], up: -.04 }),
  idle: t => ({ buste: [s(t * 2) * 1.5, 0, s(t) * 1.5], tete: [s(t * 2 + 1) * 2, s(t * .7) * 8, s(t * .9) * 3], brasG: [0, 0, 4 + s(t * 2) * 3], brasD: [0, 0, -4 - s(t * 2) * 3], up: 0 }),
  run: t => { const a = t * 13; return { bassin: [8, 0, 0], buste: [6, s(a) * 9, 0], tete: [-10, 0, s(a) * 4], cuisseG: [s(a) * 48, 0, 0], cuisseD: [-s(a) * 48, 0, 0], tibiaG: [35 - s(a + 1) * 35, 0, 0], tibiaD: [35 + s(a + 1) * 35, 0, 0], brasG: [s(a) * 55, 0, 6], brasD: [-s(a) * 55, 0, -6], avantG: [-55, 0, 0], avantD: [-55, 0, 0], up: Math.abs(s(a)) * .09 } },
  brandit: t => ({ buste: [-4, 0, s(t * 5) * 3], tete: [-8, 0, s(t * 5) * 5], brasG: [0, 0, 128], brasD: [0, 0, -128], cuisseG: [-6 * Math.abs(s(t * 5)), 0, 5], cuisseD: [-6 * Math.abs(s(t * 5)), 0, -5] }),
  cheer: t => { const j = Math.abs(s(t * 6)); return { buste: [-6, 0, s(t * 6) * 5], tete: [-10, 0, s(t * 6) * 8], brasG: [0, 0, 125 + s(t * 12) * 14], brasD: [0, 0, -125 - s(t * 12) * 14], avantG: [0, 0, 15], avantD: [0, 0, -15], cuisseG: [-18 * j, 0, 10 * j], cuisseD: [-18 * j, 0, -10 * j], tibiaG: [30 * j, 0, 0], tibiaD: [30 * j, 0, 0], up: j * .32 } },
  sad: t => ({ bassin: [6, 0, 0], buste: [16, 0, 0], tete: [24 + s(t * 1.5) * 3, s(t * 1.8) * 9, 0], brasG: [-12, 0, -8], brasD: [-12, 0, 8] }),
  wave: t => ({ buste: [0, 0, 4], tete: [0, 0, 8 + s(t * 3) * 4], brasD: [0, 0, -120], avantD: [0, 0, -20 + s(t * 11) * 28], brasG: [0, 0, 6] }),
  dance: t => { const a = t * 6.5; return { bassin: [0, s(a) * 16, s(a) * 9], buste: [0, -s(a) * 14, -s(a) * 14], tete: [s(a * 2) * 8, 0, s(a) * 12], brasG: [-40 + s(a) * 45, 0, 55 + s(a) * 40], brasD: [-40 - s(a) * 45, 0, -55 + s(a) * 40], avantG: [-60, 0, 0], avantD: [-60, 0, 0], cuisseG: [-14 - s(a) * 18, 0, 5], cuisseD: [-14 + s(a) * 18, 0, -5], tibiaG: [26 + s(a) * 20, 0, 0], tibiaD: [26 - s(a) * 20, 0, 0], up: Math.abs(s(a)) * .07 } },
  sit: t => ({ buste: [s(t * 2) * 2, 0, 0], tete: [0, s(t * .8) * 8, 0], cuisseG: [-86, 6, 0], cuisseD: [-86, -6, 0], tibiaG: [70, 0, 0], tibiaD: [70, 0, 0], brasG: [-34, 0, 6], brasD: [-34, 0, -6], avantG: [-30, 0, -10], avantD: [-30, 0, 10], up: -.27 }),
  sleep: t => ({ ...POSES.sit(0), buste: [10 + s(t * 1.6) * 3, 0, 0], tete: [20 + s(t * 1.6) * 5, 0, 10] }),
  mort: t => { const k = Math.max(0, s(t * 5.3)) ** 12 * 14; return { buste: [-6, 0, 4], tete: [-16, 24, 10], brasG: [-10, 0, 96], brasD: [14, 0, -58 - k], avantG: [-26, 0, 0], avantD: [-34, 0, 0], cuisseG: [-24, 0, 16], cuisseD: [12 + k, 0, -10], tibiaG: [48, 0, 0], tibiaD: [16, 0, 0], up: 0 } },
  fall: t => ({ buste: [0, 0, s(t * 18) * 10], brasG: [s(t * 22) * 40, 0, 120], brasD: [-s(t * 22) * 40, 0, -120], cuisseG: [s(t * 20) * 40, 0, 12], cuisseD: [-s(t * 20) * 40, 0, -12], tibiaG: [40, 0, 0], tibiaD: [40, 0, 0], tete: [-14, 0, 0] }),
  think: t => ({ tete: [4, 10 + s(t) * 6, 12], brasD: [-66, 0, 12], avantD: [-84, 0, 34], brasG: [-34, 0, -6], avantG: [-70, 0, -40] }),
  sneak: t => { const a = t * 7; return { ...POSES.run(t * .5), bassin: [24, 0, 0], tete: [-26, 0, 0], brasG: [-70, 0, 0], brasD: [-70 + s(a) * 8, 0, 0], avantG: [-40, 0, 0], avantD: [-40, 0, 0] } },
  point: t => ({ buste: [0, 12, 0], tete: [0, -8, s(t * 2) * 3], brasD: [-20, 0, -78], avantD: [0, 0, -10 + s(t * 5) * 4], brasG: [0, 0, 30], avantG: [-60, 0, -60] }),
  stir: t => ({ buste: [12, s(t * 5) * 6, 0], tete: [10, 0, s(t * 2.5) * 6], brasD: [-62, s(t * 5) * 22, 0], avantD: [-40, 0, 0], brasG: [-30, 0, 14], avantG: [-50, 0, 0] }),
  ride: t => ({ buste: [8 + s(t * 8) * 4, 0, 0], tete: [-6, 0, s(t * 4) * 6], cuisseG: [-62, 0, 26], cuisseD: [-62, 0, -26], tibiaG: [40, 0, 0], tibiaD: [40, 0, 0], brasG: [-58, 0, 4], brasD: [-58, 0, -4], avantG: [-26, 0, 0], avantD: [-26, 0, 0], up: -.24 }),
}
// certaines attitudes changent aussi le visage, toutes seules
const AUTO = { fall: 'panique', sad: 'triste' }
const NEG = new Set(['brasG', 'brasD', 'avantG', 'avantD', 'cuisseG', 'cuisseD', 'tibiaG', 'tibiaD'])

/** Survêtement vert : bandes blanches sur les manches et les jambes, fermeture éclair, numéro devant et en grand dans le dos. */
const plaques = new Map()
function numero(n, dos) {
  const k = n + (dos ? 'd' : ''); if (!plaques.has(k)) { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 256; const x = cv.getContext('2d'), t0 = typeof n === 'number' ? String(n).padStart(2, '0') : n
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffffff'; x.font = `${dos ? 230 : 210}px Titre, sans-serif`; x.fillText(t0, 160, 138)
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; plaques.set(k, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .8 })) }
  return plaques.get(k)
}
const BANDE = new THREE.MeshStandardMaterial({ color: '#f7f7f2', roughness: .75 }), ZIP = new THREE.MeshStandardMaterial({ color: '#d5dbe0', metalness: .6, roughness: .35 })
function survetement(p, n, ombre) {
  const pose = (os, g, m, x, y, z, q) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (q) o.quaternion.copy(q); o.castShadow = ombre; p.root.add(o); o.updateMatrixWorld(true); p.bones[os].attach(o); return o }, C = THREE.CylinderGeometry, P = Math.PI
  const ou = b => p.root.worldToLocal(p.bones[b].getWorldPosition(new V()))
  pose('buste', new C(.264, .264, .15, 20, 1, true, .02, .72), numero(n), 0, .72, -.03).castShadow = false; pose('buste', new C(.266, .266, .3, 24, 1, true, P - .72, 1.44), numero(n, true), 0, .69, .015).castShadow = false
  pose('buste', new C(.264, .264, .34, 6, 1, true, -.03, .06), ZIP, 0, .68, -.028).castShadow = false
  // une bande le long de chaque membre, côté extérieur
  const bande = (os, a, b, r, s) => { const d = b.clone().sub(a), L = d.length(), q = new Q().setFromUnitVectors(new V(0, 1, 0), d.normalize()), ext = new V(s, 0, 0); ext.addScaledVector(d, -ext.dot(d)).normalize(); if (Math.abs(d.x) > .8) ext.set(0, 1, 0).addScaledVector(d, -d.y).normalize(); const m = a.clone().add(b).multiplyScalar(.5).addScaledVector(ext, r); pose(os, new THREE.CapsuleGeometry(.034, L * .9, 4, 10), BANDE, m.x, m.y, m.z, q).castShadow = false }
  for (const c of ['G', 'D']) { const e = ou('bras' + c), k = ou('avant' + c), h = ou('cuisse' + c), g = ou('tibia' + c), s = Math.sign(e.x) || 1, main = k.clone().add(k.clone().sub(e).multiplyScalar(.8)), pied = new V(g.x, .1, g.z)
    bande('bras' + c, e, k, .075, s); bande('avant' + c, k, main, .068, s); bande('cuisse' + c, h, g, .095, s); bande('tibia' + c, g, pied, .088, s) }
}

/** Enfile un dossard orange numéroté par-dessus le survêtement. */
export function dossard(p, n) {
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 256; const x = cv.getContext('2d'); x.fillStyle = '#ff8a1f'; x.fillRect(0, 0, 384, 256); x.fillStyle = '#fff3df'; x.fillRect(0, 0, 384, 14); x.fillRect(0, 242, 384, 14); x.fillStyle = '#1b1e25'; x.font = '220px Titre, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 192, 138)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshStandardMaterial({ map: t, roughness: .8, side: 2 })
  for (const [r, z, a] of [[.276, -.026, -1.15], [.28, .012, Math.PI - 1.15]]) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .3, 24, 1, true, a, 2.3), m); o.position.set(0, .7, z); p.root.add(o); o.updateMatrixWorld(true); p.bones.buste.attach(o) }
}

export class Perso extends THREE.Group {
  constructor(a, { shadow = true } = {}) {
    super(); if (a.n != null) a = { ...a, o: 0, h: 0, c: 2 }; this.a = a
    const root = this.root = cloneSkinned(gltf.scene); this.add(root)
    const col = { Pull: COLORS[a.c % 12], Peau: SKINS[a.s % 6], Cheveux: HAIRS[a.l % 10], Sourcil: new THREE.Color(HAIRS[a.l % 10]).multiplyScalar(.55).getStyle() }
    const pant = ['#3b4a78', '#5b4636', '#2f3340', '#7a5c8f'][a.c % 4]; col.Pantalon = a.o === 1 ? SKINS[a.s % 6] : pant
    if (a.n != null) { col.Pull = '#27519c'; col.Pantalon = '#1f4284'; col.Motif = '#27519c'; col.Chaussure = '#f4f4f0' }
    if (a.c === 0) col.Rouge = '#2f7be0'
    const hat = a.h % 11, x = a.x % 8, big = hat && hat !== 8 && hat !== 10
    const keep = new Set(['tete', 'joues', 'jambes', 'sourcils', 'yeux' + a.e % 5, 'tenue' + a.o % 3, 'bras0', 'chev' + a.k % 9, 'chap' + hat, 'acc' + x])
    if (!big) keep.add('chev' + a.k % 9 + 'h'); if (a.k === 8) keep.add('chev8x')
    if (x === 1 || x === 2) keep.delete('sourcils')
    this.mouths = {}; this.eyes = null; this.brows = null; this.parle = 0; const kill = []
    this.bones = {}
    root.traverse(o => {
      if (o.isBone) this.bones[o.name] = o
      const top = o.parent?.isMesh === false && /^(bouche\d|triste|oh)/.test(o.parent?.name) ? o.parent.name : o.name
      if (/^(bouche\d|triste|oh)/.test(o.name) && !o.isBone) { (this.mouths[o.name.replace(/_.*/, '')] ||= []).push(o); o.visible = false; return }
      if (/^(yeux|tenue|chev|chap|acc|tete|joues|jambes|sourcils|bras\d)/.test(o.name) && !o.isBone && !o.name.includes('_') && !keep.has(o.name)) kill.push(o)
      if (/^yeux\d$/.test(o.name) && keep.has(o.name)) this.eyes = o; if (o.name === 'sourcils' && keep.has(o.name)) this.brows = o; if (o.name === 'acc2' && keep.has(o.name)) this.noires = o
    })
    kill.forEach(o => o.removeFromParent()); this.col = col; root.traverse(o => { if (o.isMesh && o.material.name === 'Peau') this.peau0 ||= o.material })
    root.traverse(o => { if (o.isMesh) { o.material = Array.isArray(o.material) ? o.material.map(m => material(m, col[m.name])) : material(o.material, col[o.material.name]); o.castShadow = shadow && o.material.name !== 'Joue'; o.receiveShadow = shadow; o.frustumCulled = false } })
    this.mouth('bouche' + a.m % 5)
    root.updateMatrixWorld(true)
    if (a.n != null) survetement(this, a.n, shadow)
    this.rest = {}; const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), p = new V(), sc = new V()
    for (const [n, b] of Object.entries(this.bones)) { const w = new Q(); M.multiplyMatrices(inv, b.matrixWorld).decompose(p, w, sc); this.rest[n] = { l: b.quaternion.clone(), w, wi: w.clone().invert() } }
    this.t = Math.random() * 9; this.w = { idle: 1 }; this.state = 'idle'; this.blink = 2 + Math.random() * 3; this.speed = 1; this.up = 0
    this.update(0)
  }
  /** Change d'attitude en douceur. */
  play(name, sec = 0) { if (POSES[name]) { this.state = name; clearTimeout(this._b); if (sec) this._b = setTimeout(() => { this.state = 'idle'; this.mouth() }, sec * 1000) } return this }
  mouth(n) { this.bouche = n ||= 'bouche' + this.a.m % 5; this._m = null; return this.levres(n) }
  levres(n) { if (this.masque) n = null; if (this._m === n) return this; this._m = n; for (const k in this.mouths) this.mouths[k].forEach(o => { o.visible = k === n }); return this }
  /** Expression du visage (voir HUMEURS dans visage.js), pendant sec secondes ; sans nom : retour au visage normal. o.vite : vitesse du changement. */
  visage(nom, sec = 0, o) {
    clearTimeout(this._v); this.auto = false; this.humeur = nom || null
    if (nom && HUMEURS[nom]) { this.face ||= new Visage(this, material(this.peau0, this.col.Peau), this.col.Sourcil); this.face.mets(nom, o); if (sec) this._v = setTimeout(() => this.visage(), sec * 1000) } else this.face?.enleve()
    return this
  }
  neutre(on) { this.masque = !on; if (this.eyes) this.eyes.visible = on; for (const o of [this.brows, this.noires]) if (o) o.visible = on; this._m = 0; this.levres(this.bouche) }
  update(dt) {
    if (dt && this.state !== this._e) { this._e = this.state; const a = AUTO[this.state]; if (this.auto && !a) { this.auto = false; this.visage() } else if (a && (!this.humeur || this.auto)) { this.visage(a); this.auto = true } }
    if (this.parle > 0) { this.parle -= dt; if (!this.masque) this.levres(this.parle > 0 && Math.sin(this.t * 24) + Math.sin(this.t * 15.3) * .6 > 0 ? 'oh' : this.bouche) }
    if (this.cle) this.cle.rotateZ(dt * (this.state === 'idle' ? 1.2 : 4))
    this.t += dt * this.speed; const k = 1 - Math.exp(-dt * 11)
    for (const n in POSES) { const g = n === this.state ? 1 : 0, w = this.w[n] || 0; const v = dt ? w + (g - w) * k : g; if (v > .01) this.w[n] = v; else delete this.w[n] }
    const acc = {}; let up = 0, av = 0, sum = 0
    for (const n in this.w) sum += this.w[n]
    for (const n in this.w) { const p = (this.allures?.[n] || POSES[n])(this.t), w = this.w[n] / sum; up += (p.up || 0) * w; av += (p.av || 0) * w; for (const b in p) if (b !== 'up' && b !== 'av') { const a = acc[b] ||= [0, 0, 0]; a[0] += p[b][0] * w; a[1] += p[b][1] * w; a[2] += p[b][2] * w } }
    for (const n in this.rest) { const r = this.rest[n], a = acc[n], b = this.bones[n]; if (!a) { b.quaternion.copy(r.l); continue }
      E.set(a[0] * Math.PI / 180, a[1] * Math.PI / 180, a[2] * Math.PI / 180, 'ZYX'); TMP.setFromEuler(E)
      TMP2.copy(r.wi).multiply(TMP).multiply(r.w); b.quaternion.copy(r.l).multiply(TMP2) }
    this.up = up; this.root.position.y = up; this.root.position.z = av; if (dt) this.suivi?.()
    this.blink -= dt; if (this.blink < -.16) this.blink = 1.6 + Math.random() * 4
    this.face?.update(dt, this.parle > 0, this.state === 'sleep' || (this.blink < 0 && this.humeur !== 'rage'))
    if (this.eyes) { this._ey ??= this.eyes.scale.clone(); const c = this.state === 'sleep' ? .12 : this.blink < 0 ? Math.max(.08, Math.abs(this.blink + .08) / .08) : 1; this.eyes.scale.set(this._ey.x, this._ey.y, this._ey.z); this.eyes.scale[this.axe ||= axis(this.eyes)] *= c }
  }
}
function axis(o) { // axe local le plus vertical
  const q = o.getWorldQuaternion(new Q()), up = new V(0, 1, 0).applyQuaternion(q.invert()); const a = [Math.abs(up.x), Math.abs(up.y), Math.abs(up.z)]; return ['x', 'y', 'z'][a.indexOf(Math.max(...a))] }

// ---------- lumière commune + photos d'identité ----------
export function lights(scene, renderer, { shadow = 2048, size = 14 } = {}) {
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5
  const hemi = new THREE.HemisphereLight('#dff1ff', '#c9b59a', .9), sun = new THREE.DirectionalLight('#fff0d8', 2.4); sun.position.set(-6, 12, 9)
  sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); const c = sun.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 50; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 5
  scene.add(hemi, sun, sun.target); return { hemi, sun }
}
let photo; const cache = new Map()
export function studio() { // petit rendu hors écran, partagé
  if (photo) return photo
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1
  const sc = new THREE.Scene(), l = lights(sc, r, { shadow: 512 }); l.sun.castShadow = false; const cam = new THREE.PerspectiveCamera(24, 1, .1, 50)
  return photo = { r, sc, cam }
}
export function shoot(obj, w, h, from, at) { const { r, sc, cam } = studio(); r.setPixelRatio(1); r.setSize(w, h, false); cam.aspect = w / h; cam.position.set(...from); cam.lookAt(...at); cam.updateProjectionMatrix(); sc.add(obj); r.render(sc, cam); sc.remove(obj); return r.domElement.toDataURL('image/webp', .92) }
export function avatarSVG(a, { sad = false } = {}) { // garde ce nom : renvoie une image du personnage 3D
  const key = JSON.stringify(a) + sad
  if (!cache.has(key)) { let src = ''; try { const p = new Perso(a, { shadow: false }); p.play(sad ? 'sad' : 'idle'); if (sad) p.mouth('triste'); p.t = .4; p.w = { [p.state]: 1 }; p.update(0); p.rotation.y = -.22; src = shoot(p, 340, 400, [0, 1.25, 5.6], [0, sad ? .86 : .99, 0]) } catch (e) { console.warn(e) } cache.set(key, src) }
  return `<img class="av" alt="" src="${cache.get(key)}">`
}
