// Les plaies qui restent : chaque mort ajoute des trous, du sang séché et des hématomes, gardés jusqu'à la fin de la partie.
// Les formes sont calculées une seule fois sur un mannequin, puis collées au squelette : elles suivent le corps.
import * as T from 'three'
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Perso } from '/quai13/avatar.js'
import { encre } from '/quai13/sang.js'

const PI = Math.PI, V = (x, y, z) => new T.Vector3(x, y, z)
/** Hasard toujours identique pour un même joueur : ses plaies ne changent pas de place d'une épreuve à l'autre. */
export const hasard = txt => { let h = 2166136261; for (const c of String(txt)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 } }
const melange = (L, r) => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]] } return L }

// ---------- matières ----------
const toile = (f, w = 256) => { const cv = document.createElement('canvas'); cv.width = cv.height = w; f(cv.getContext('2d'), w); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t }
const colle = (map, o) => new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .65, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, ...o })
let M = null
const matieres = () => M ||= {
  bleu: colle(toile(x => { // hématome : jaune sur le bord, violet, presque noir au milieu
    const r = hasard('bleu'), tas = (n, d, R, c) => { for (let i = 0; i < n; i++) { const a = r() * 7, q = r() * d, X = 128 + Math.cos(a) * q, Y = 128 + Math.sin(a) * q, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, c + 'cc'); g.addColorStop(.55, c + '77'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 256, 256) } }
    tas(7, 48, 72, '#8f8a2a'); tas(9, 38, 62, '#6a2a86'); tas(7, 26, 44, '#451563'); tas(5, 18, 26, '#1f0a38')
  })),
  sang: null,
  fil: colle(toile(x => { x.lineCap = 'round'; x.strokeStyle = '#8c1220'; x.lineWidth = 17; x.beginPath(); x.moveTo(24, 134); x.quadraticCurveTo(128, 112, 232, 134); x.stroke(); x.strokeStyle = '#17101a'; x.lineWidth = 11; for (let i = 0; i < 6; i++) { const X = 40 + i * 35; x.beginPath(); x.moveTo(X - 5, 92); x.lineTo(X + 6, 162); x.stroke() } })),
  pansement: colle(toile(x => { x.translate(128, 128); for (const a of [.75, -.75]) { x.save(); x.rotate(a); x.fillStyle = '#c99a68'; x.beginPath(); x.roundRect(-116, -30, 232, 60, 28); x.fill(); x.fillStyle = '#e8c293'; x.beginPath(); x.roundRect(-111, -26, 222, 50, 24); x.fill(); x.restore() } x.fillStyle = '#b3222c'; x.beginPath(); x.ellipse(3, 2, 22, 18, .4, 0, 7); x.fill() }), { roughness: .9 }),
  chair: new T.MeshStandardMaterial({ color: '#c2303b', roughness: .28, emissive: '#4a0008', emissiveIntensity: .35 }),
  noir: new T.MeshStandardMaterial({ color: '#190003', roughness: .5 }),
  os: new T.MeshStandardMaterial({ color: '#f3e8cf', roughness: .5 }),
  bosse: new T.MeshStandardMaterial({ color: '#74347f', roughness: .4 }),
}

// ---------- le mannequin ----------
let moule = null
function mannequin() {
  if (moule) return moule
  const p = new Perso({ n: 0, s: 0, l: 0, k: 0, e: 0, m: 0, x: 0 }, { shadow: false }); for (const n in p.rest) p.bones[n].quaternion.copy(p.rest[n].l); p.updateMatrixWorld(true)
  const zones = {}, ou = b => p.bones[b].getWorldPosition(V())
  p.root.traverse(o => { if (!o.isSkinnedMesh) return; const z = [o.name, o.parent.name].map(n => /^(tete|tenue|bras|jambes)/.exec(n)?.[1]).find(Boolean); if (!z) return; const m = new T.Mesh(o.geometry, new T.MeshBasicMaterial({ side: 2 })); m.matrixAutoUpdate = false; m.matrix.copy(o.matrixWorld); m.matrixWorld.copy(o.matrixWorld); (zones[z] ||= []).push(m) })
  return moule = { zones, ou, formes: new Map() }
}
const rayon = new T.Raycaster()
/** Point de la peau (ou du tissu) vu de face (s = 1) ou de dos (s = -1), avec sa direction. */
function peau(zone, x, y, s = 1) {
  const L = mannequin().zones[zone], tir = (x, y) => { rayon.set(V(x, y, 3 * s), V(0, 0, -s)); return rayon.intersectObjects(L, false)[0] }, h = tir(x, y); if (!h) return null
  const e = .025, a = tir(x + e, y)?.point || h.point, b = tir(x, y + e)?.point || h.point, n = a.clone().sub(h.point).cross(b.clone().sub(h.point)); if (n.lengthSq() < 1e-12) n.set(0, 0, 1); n.normalize(); if (n.z * s < 0) n.negate()
  return { p: h.point, n, m: h.object }
}
const pret = g => { const q = g.index ? g.toNonIndexed() : g; for (const k in q.attributes) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q }
/** Une forme déjà calculée (clé unique) ou nouvelle : liste de [matière, os, géométrie]. */
function forme(cle, f) { const F = mannequin().formes; if (!F.has(cle)) F.set(cle, f() || []); return F.get(cle) }

function tache(zone, os, mat, x, y, t, { s = 1, tourne = 0, ecart = .004, haut = 1 } = {}) {
  const q = peau(zone, x, y, s); if (!q) return []; const o = new T.Object3D(); o.position.copy(q.p); o.lookAt(q.p.clone().add(q.n)); o.rotateZ(tourne); const L = []
  for (const m of mannequin().zones[zone]) { const g = new DecalGeometry(m, q.p, o.rotation, V(t, t * haut, Math.max(.16, t * .7))); if (!g.attributes.position?.count) continue
    const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * ecart, P.getY(i) + N.getY(i) * ecart, P.getZ(i) + N.getZ(i) * ecart); L.push([mat, os, pret(g)]) }
  return L
}
/** Un trou de balle : bord de chair, fond noir, sang séché autour, coulure. */
function trou(zone, os, x, y, r, s = 1, ecart = .004) {
  return forme(['trou', zone, x, y, r, s].join(), () => {
    const q = peau(zone, x, y, s); if (!q) return; const o = new T.Object3D(); o.position.copy(q.p).addScaledVector(q.n, ecart); o.lookAt(o.position.clone().add(q.n)); o.updateMatrix(); const mets = (g, m) => [m, os, pret(g.applyMatrix4(o.matrix))]
    const L = tache(zone, os, 'sang', x, y, r * 5.4, { s, tourne: x * 40 + y * 17, ecart })
    L.push(mets(new T.TorusGeometry(r, r * .3, 10, 22).scale(1, .94, .8), 'chair'), mets(new T.CircleGeometry(r * .98, 22).translate(0, 0, r * .07), 'noir'))
    if (r > .055 && zone === 'tenue') for (const k of [-.36, .34]) L.push(mets(new T.CapsuleGeometry(r * .13, r * 1.35, 4, 8).rotateZ(PI / 2 + .12).translate(0, r * k, r * .16), 'os')) // les côtes
    for (const [dx, l] of [[-.3, 2.1], [.35, 1.4]]) { const c = peau(zone, x + dx * r, y - r * (1 + l / 2), s); if (!c) continue; const d = new T.Object3D(); d.position.copy(c.p).addScaledVector(c.n, ecart * .8); d.lookAt(d.position.clone().add(c.n)); d.updateMatrix(); L.push(['chair', os, pret(new T.CapsuleGeometry(r * .17, r * l, 4, 8).scale(1, 1, .5).applyMatrix4(d.matrix))]) }
    return L })
}
const TISSU = .03 // le numéro et la fermeture éclair flottent un peu au-dessus de la veste : les plaies passent par-dessus
const bleu = (x, y, t) => () => forme(['bleu', x, y, t].join(), () => tache('tete', 'tete', 'bleu', x, y, t, { tourne: x * 30 }))
/** Œil au beurre noir : tout le tour de l'œil, et une poche gonflée dessous. */
const cocard = s => () => forme('cocard' + s, () => { const L = tache('tete', 'tete', 'bleu', .165 * s, 1.31, .42, { tourne: s }), q = peau('tete', .185 * s, 1.205); if (q) { const o = new T.Object3D(); o.position.copy(q.p); o.lookAt(q.p.clone().add(q.n)); o.updateMatrix(); L.push(['bosse', 'tete', pret(new T.SphereGeometry(1, 20, 12).scale(.092, .036, .03).rotateZ(.16 * s).applyMatrix4(o.matrix))]) } return L })
const bosse = (x, y, r) => () => forme(['bosse', x, y].join(), () => { const L = tache('tete', 'tete', 'bleu', x, y, r * 4.4), q = peau('tete', x, y); if (q) L.push(['bosse', 'tete', pret(new T.SphereGeometry(1, 20, 14).scale(r, r * .92, r * .72).translate(q.p.x, q.p.y, q.p.z))]); return L })
const decal = (mat, x, y, t, a) => () => forme([mat, x, y].join(), () => tache('tete', 'tete', mat, x, y, t, { tourne: a, ecart: .007 }))
/** La balle traverse : un trou devant, un plus gros dans le dos. */
const buste = (x, y, r0, r = +(r0 * 1.15).toFixed(4)) => () => [...trou('tenue', 'buste', x, y, r, 1, TISSU), ...trou('tenue', 'buste', x * .9, y - .01, r * 1.12, -1, TISSU)]
const membre = (zone, a, b, k, r0, r = +(r0 * 1.2).toFixed(4)) => () => { const { ou } = mannequin(), A = ou(a), B = b ? ou(b) : A.clone().add(A.clone().sub(ou(a.replace('avant', 'bras').replace('tibia', 'cuisse')))), q = A.lerp(B, k), x = +q.x.toFixed(3), y = +q.y.toFixed(3); return [...trou(zone, a, x, y, r, 1), ...trou(zone, a, x, y, r, -1)] }
const crane = (x, y, r) => () => trou('tete', 'tete', x, y, r)

/** Les plaies d'un joueur, dans l'ordre où il les reçoit : une liste par mort. */
function dossier(id) {
  const r = hasard(id), s = r() < .5 ? 1 : -1, c = s > 0 ? ['G', 'D'] : ['D', 'G']
  const corps = [buste(-.13 * s, .76, .046), ...melange([buste(.12 * s, .6, .058), membre('bras', 'bras' + c[0], 'avant' + c[0], .55, .032), membre('jambes', 'cuisse' + c[1], 'tibia' + c[1], .6, .04), buste(-.1 * s, .54, .066), membre('jambes', 'tibia' + c[0], null, .35, .036)], r), ...melange([buste(.03 * s, .7, .075), membre('bras', 'bras' + c[1], 'avant' + c[1], .6, .034), membre('jambes', 'cuisse' + c[0], 'tibia' + c[0], .55, .042), buste(.15 * s, .79, .05), membre('jambes', 'tibia' + c[1], null, .3, .038)], r)]
  const tete = [cocard(s), ...melange([bleu(-.29 * s, 1.12, .3), decal('fil', .27 * s, 1.09, .25, .5 * s), bosse(.17 * s, 1.5, .062), crane(-.23 * s, 1.44, .04)], r), cocard(-s), ...melange([decal('pansement', -.3 * s, 1.13, .22, .2), bleu(.02, .95, .3), crane(.3 * s, 1.2, .044), decal('fil', -.05 * s, 1.47, .28, -.3 * s), bleu(.33 * s, 1.35, .3)], r), crane(.02 * s, 1.5, .055)]
  // chaque mort laisse un trou et une marque au visage 
  const file = [...corps], jours = []; for (let i = 0; i < 12; i++) jours.push([...(file.length ? [file.shift()] : []), ...(tete[i] ? [tete[i]] : [])]); return jours
}
const dossiers = new Map()

/** Rend le personnage p aussi amoché que n morts l'exigent (id : le joueur, pour garder les mêmes plaies). */
export function amoche(p, id, n) {
  if (!n || p.amoche === n) return p; p.amoche = n; M?.sang || (matieres().sang = encre()[2].clone(), M.sang.roughness = .5, M.sang.polygonOffsetFactor = M.sang.polygonOffsetUnits = -2)
  if (!dossiers.has(id)) dossiers.set(id, dossier(id)); const L = dossiers.get(id).slice(0, n).flat().flatMap(f => f()); p.plaies?.forEach(o => { o.removeFromParent(); o.geometry.dispose() }); p.plaies = []
  let ref = null; p.root.traverse(o => { if (o.isSkinnedMesh && !ref) ref = o }); const os = ref.skeleton.bones, tas = new Map()
  for (const [mat, b, g] of L) { const k = os.findIndex(o => o.name === b), q = g.clone(), N = q.attributes.position.count, I = new Uint16Array(N * 4), P = new Float32Array(N * 4); for (let i = 0; i < N; i++) { I[i * 4] = k; P[i * 4] = 1 } q.setAttribute('skinIndex', new T.BufferAttribute(I, 4)); q.setAttribute('skinWeight', new T.BufferAttribute(P, 4)); if (!tas.has(mat)) tas.set(mat, []); tas.get(mat).push(q) }
  const rang = { bleu: 1, sang: 2, fil: 3, pansement: 4 }
  for (const [mat, G] of tas) { const m = new T.SkinnedMesh(mergeGeometries(G), M[mat]); m.name = 'plaie'; m.frustumCulled = false; m.renderOrder = rang[mat] || 0; p.root.add(m); m.bind(ref.skeleton, new T.Matrix4()); p.plaies.push(m) }
  // le teint vire au cadavre, petit à petit
  const teint = p.teint0 ||= p.col.Peau, c = '#' + new T.Color(teint).lerp(new T.Color('#8d9a86'), Math.min(.42, n * .045)).getHexString(); p.root.traverse(o => { if (o.isMesh && o.material.name === 'Peau') { const m = o.material = o.material.clone(); m.color.set(c) } }); p.col.Peau = c
  return p
}
