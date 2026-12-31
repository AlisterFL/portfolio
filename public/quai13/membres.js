// Les membres perdus : à force de mourir, on perd un avant-bras, une jambe, l'autre jambe (on rampe), puis le reste.
// Rien ne change pour le jeu : la position et la vitesse des joueurs restent les mêmes, seule l'allure change.
import * as T from 'three'
import { rnd } from '/quai13/lib.js'
import { sfx } from '/quai13/sound.js'
import { POSES } from '/quai13/avatar.js'
import { W } from '/quai13/moteur.js'
import { tache, gerbe } from '/quai13/sang.js'

const s = Math.sin, V = (x, y, z) => new T.Vector3(x, y, z)
const CHAIR = new T.MeshStandardMaterial({ color: '#b3202c', roughness: .3, emissive: '#4a0008', emissiveIntensity: .4 }), OS = new T.MeshStandardMaterial({ color: '#f6ecd6', roughness: .5 }), TENUE = new T.MeshStandardMaterial({ color: '#13694f', roughness: .8 }), BLANC = new T.MeshStandardMaterial({ color: '#f4f4f0', roughness: .7 })
/** Ce qui manque au palier e (1 par mort dans la partie longue, 2 par mort dans la courte). Un bras reste toujours entier. */
export function manque(e, c) { const o = c === 'G' ? 'D' : 'G', L = []; if (e >= 3) L.push(e >= 9 ? 'bras' + c : 'avant' + c); if (e >= 5) L.push((e >= 11 ? 'cuisse' : 'tibia') + o); if (e >= 7) L.push((e >= 11 ? 'cuisse' : 'tibia') + c); return L }

/** Le moignon : chair à vif, bout d'os et coulures, au bout de ce qui reste du membre. */
function moignon(p, os) {
  const b = p.bones[os], c = os.at(-1), type = os.slice(0, -1), g = new T.Group(), r = { avant: .078, bras: .1, tibia: .1, cuisse: .12 }[type], m = (geo, mat, y, k = 1) => { const o = new T.Mesh(geo, mat); o.position.y = y; o.scale.y = k; o.castShadow = false; g.add(o); return o }
  m(new T.SphereGeometry(r, 18, 12), CHAIR, 0, .62); m(new T.TorusGeometry(r * .92, r * .2, 8, 20).rotateX(Math.PI / 2), TENUE, -r * .22); m(new T.CapsuleGeometry(r * .24, r * .5, 4, 10), OS, r * .62); for (const x of [-.24, .24]) { const o = m(new T.SphereGeometry(r * .22, 10, 8), OS, r * 1.05); o.position.x = x * r }
  g.position.copy(b.position); const dir = type === 'bras' ? V(Math.sign(b.position.x), -.15, 0) : type === 'cuisse' ? V(0, -1, 0) : b.position.clone(); g.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize()); if (type !== 'bras' && type !== 'cuisse') g.translateY(-.03); b.parent.add(g); return g
}

const rampe = (c, tronc) => t => { const a = t * 7, x = s(a); return { bassin: [80, 0, x * 7], buste: [-12, x * 7, 0], tete: [-54, 0, -x * 6], ['bras' + c]: [-120 - x * 25, 0, 0], ['avant' + c]: [-20, 0, 0], ['bras' + (c === 'G' ? 'D' : 'G')]: [-135 + x * 38, 0, 0], ['avant' + (c === 'G' ? 'D' : 'G')]: [-28 - x * 24, 0, 0], cuisseG: [8 + x * 14, 0, 6], cuisseD: [8 - x * 14, 0, -6], up: -.25 + Math.max(0, s(a + 1)) * .035, av: tronc ? -.4 : -.28 } }
/** Les attitudes d'un éclopé : boiter, sautiller sur une jambe, tenir sur ses moignons ou ramper. */
function allures(L, e, c) {
  const jambes = L.filter(o => /^(tibia|cuisse)/.test(o)), P = {}, k = c === 'G' ? -1 : 1, o = c === 'G' ? 'D' : 'G' // la première jambe perdue est du côté o
  for (const n in POSES) { const f = POSES[n]; if (n === 'mort' || n === 'fall' || n === 'sit' || n === 'sleep') continue
    if (jambes.length === 2) { const bas = L.some(x => x.startsWith('cuisse')) ? -.4 : -.2; P[n] = n === 'run' || n === 'sneak' ? rampe(c, bas < -.3) : t => { const a = f(t); return { ...a, bassin: a.bassin ? a.bassin.map(v => v * .5) : [0, 0, s(t * 1.7) * 3], cuisseG: [0, 0, 5], cuisseD: [0, 0, -5], up: Math.max(0, a.up || 0) * .6 + bas } } }
    else if (jambes.length) P[n] = n === 'run' || n === 'sneak' ? t => { const a = t * 9, h = Math.abs(s(a)); return { bassin: [10, 0, k * 6], buste: [8 - h * 10, s(a) * 6, 0], tete: [-8, 0, s(a * 2) * 5], ['cuisse' + c]: [-34 * h, 0, 0], ['tibia' + c]: [44 * h, 0, 0], ['cuisse' + o]: [-14 + s(a * 2) * 22, 0, 0], brasG: [s(a * 2) * 24, 0, 52], brasD: [s(a * 2) * 24, 0, -52], up: h * .2 } } : t => { const a = f(t), b = a.bassin || [0, 0, 0]; return { ...a, bassin: [b[0], b[1], b[2] + k * 5 + s(t * 3.1) * 3], ['cuisse' + o]: [-10 + s(t * 2.3) * 8, 0, 0], ['cuisse' + c]: n === 'tire' ? a['cuisse' + c] : [0, 0, 0], ['tibia' + c]: n === 'tire' ? a['tibia' + c] : [0, 0, 0], up: (a.up || 0) * .7 } }
    else if (e >= 2 && n === 'run') P[n] = t => { const a = f(t * .85), x = s(t * 11); return { ...a, bassin: [10, 0, x * 9], buste: [10, x * 9, -x * 8], ['cuisse' + o]: [x * 14, 0, 0], ['tibia' + o]: [4, 0, 0], ['bras' + o]: [-18, 0, 0], up: Math.max(0, x) * .1 } }
  }
  return P
}

/** Met le personnage p au palier e ; c : le côté du premier bras perdu. */
export function mutile(p, e, c) {
  if (p.palier === e) return p; p.palier = e; const L = manque(e, c); p.moignons?.forEach(g => g.removeFromParent()); for (const n of ['avant', 'bras', 'tibia', 'cuisse']) for (const x of 'GD') p.bones[n + x].scale.setScalar(1)
  for (const os of L) p.bones[os].scale.setScalar(.001); p.moignons = L.map(os => moignon(p, os)); p.allures = allures(L, e, c)
  // en se traînant, il laisse une trace : douze taches au plus, la plus vieille est réutilisée
  const jambes = L.filter(o => /^(tibia|cuisse)/.test(o)).length, T2 = []; let lx = null, lz = 0
  p.suivi = jambes ? () => { if (p.state !== 'run' || !p.parent || Math.abs(p.position.y) > .05) { lx = null; return } const o = p.position; if (lx === null) { lx = o.x; lz = o.z; return } const d = Math.hypot(o.x - lx, o.z - lz); if (d < (jambes > 1 ? .3 : .6)) return
    let m = T2.length < 12 ? null : T2.shift(); if (!m?.parent) m = tache(o.x, o.z, 1, 0, .012); m.position.x = (o.x + lx) / 2; m.position.z = (o.z + lz) / 2; if (jambes > 1) { m.scale.set(Math.min(.6, d) * .75, rnd(.12, .19), 1); m.rotation.z = -Math.atan2(o.z - lz, o.x - lx) } else m.scale.setScalar(rnd(.08, .15)); T2.push(m); lx = o.x; lz = o.z } : null
  return p
}

/** Le coup de trop : ce qui doit partir à cette mort s'arrache et vole. */
export function arrache(p, e, c) {
  const avant = manque(p.palier || 0, c), neuf = manque(e, c).filter(o => !avant.includes(o)); if (!neuf.length) return
  for (const os of neuf) { const type = os.slice(0, -1), v = p.bones[os].getWorldPosition(V()), jambe = /tibia|cuisse/.test(type), g = W.group({ x: v.x, y: v.y, z: v.z, s: p.scale.x }), add = (geo, mat, y, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(0, y, z); g.add(m); return m }
    add(new T.CapsuleGeometry(jambe ? .085 : .07, .2, 6, 14), TENUE, 0); add(new T.SphereGeometry(jambe ? .08 : .066, 14, 10), CHAIR, .13); add(new T.CapsuleGeometry(.022, .08, 4, 8), OS, .22); if (jambe) add(new T.SphereGeometry(1, 16, 12).scale(.095, .075, .15), BLANC, -.18, .06); else add(new T.SphereGeometry(.085, 14, 12), p.peau0 ? new T.MeshStandardMaterial({ color: p.col.Peau, roughness: .6 }) : CHAIR, -.18)
    const sol = p.position.y, x = v.x + rnd(-1.5, 1.5), z = v.z + rnd(.5, 1.5); gerbe(v, { n: 26, haut: 4, large: 1.6, morceaux: 3, sol }); W.to(g, { x, z, y: sol + .09, arc: 1.7, rx: 7.85, rz: rnd(-1, 1) }, 760, 'out').then(() => { if (!g.parent) return; sfx.squish({ v: .5, r: 1.3 }); tache(x, z, .3, 900, sol + .015) }) }
  mutile(p, e, c)
}
