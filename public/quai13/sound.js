// Musiques, ambiances et bruitages : fichiers de public/sons/ (créés par tools/sons.py). Aucune voix.
// Pour remplacer un son : dépose un fichier du même nom (ex. public/sons/accueil.mp3).
let ac, out, mus, amb; const buf = new Map()
export const opts = { music: localStorage.musique !== '0' }
const load = async n => { if (buf.has(n)) return buf.get(n); const p = fetch(`/quai13/sons/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(n)).then(b => ac.decodeAudioData(b)).catch(() => null); buf.set(n, p); const b = await p; buf.set(n, b); return b }
const NAMES = 'pop join tick whoosh slide boing fall thud good bad roll fanfare whistle coin splash kick net roar stomp launch creak sizzle squish hop curtain bubble quack stun bip plat boum croc glas nananere trombone casserole croa0 croa1 croa2 croa3 inst_marimba inst_flute inst_cuivre inst_guitare inst_steel'.split(' ')
export function unlock() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination)
    mus = ac.createGain(); amb = ac.createGain(); mus.gain.value = opts.music ? 1 : 0; amb.gain.value = opts.music ? 1 : 0; mus.connect(out); amb.connect(out); NAMES.forEach(load)
    ac.onstatechange = () => { if (ac.state === 'running') { music(cur.m, true); ambiance(cur.a, true) } }
  }
  if (ac.state === 'suspended') ac.resume()
}
function shot(n, { v = .7, r = 1, t = 0, dest = out } = {}) { const b = buf.get(n); if (!ac || ac.state !== 'running' || !(b instanceof AudioBuffer)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = r; g.gain.value = v; s.connect(g).connect(dest); s.start(ac.currentTime + t); return s }
const VOL = { tick: .35, slide: .35, roll: .45, hop: .35, curtain: .5, whoosh: .5, stomp: .9, launch: 1, creak: .5 }
export const sfx = new Proxy({}, { get: (_, n) => (o = {}) => shot(n, { v: VOL[n] ?? .65, r: 1 + (Math.random() - .5) * .05, ...(typeof o === 'object' ? o : {}) }) })
const cur = { m: null, a: null }, node = {}
async function loop(k, n, vol, dest, force) {
  if (cur[k] === n && !force) return; cur[k] = n; const old = node[k]; node[k] = null
  if (old && ac) { old.g.gain.setTargetAtTime(0, ac.currentTime, .25); old.s.stop(ac.currentTime + 1.4) }
  if (!n || !ac || ac.state !== 'running') return
  const b = await load(n); if (!b || cur[k] !== n || node[k]) return
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, ac.currentTime); g.gain.linearRampToValueAtTime(vol, ac.currentTime + .7); s.connect(g).connect(dest); s.start(); node[k] = { s, g }
}
// certains thèmes ont deux morceaux (nom.mp3 et nom2.mp3) : on alterne à chaque passage
const DUO = { accueil: 0, quiz: 0, action: 0, mystere: 0 }; let theme = null
export const music = (n, f) => { if (f) return loop('m', cur.m, .26, mus, f); if (n === theme) return; theme = n; return loop('m', n?.[0] === '=' ? n.slice(1) : n in DUO ? n + (DUO[n]++ % 2 ? 2 : '') : n, .26, mus) }
export const ambiance = (n, f) => loop('a', n && !n.startsWith('amb_') ? 'amb_' + n : n, .5, amb, f)
export function toggleMusic() { opts.music = !opts.music; localStorage.musique = opts.music ? 1 : 0; if (ac) mus.gain.value = amb.gain.value = opts.music ? 1 : 0; return opts.music }
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const semi = n => { const m = /^([A-G])([#b]?)(\d)$/.exec(n); return SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 5) * 12 }
/** Joue "E4:1 R:.5 G4:2" avec un instrument ; renvoie { dur, stop }. */
export function playTune(str, bpm = 130, inst = 'marimba') {
  let t = .05; const L = []
  for (const n of str.trim().split(/\s+/)) { const [p, b] = n.split(':'), d = b * 60 / bpm; if (p !== 'R') { const k = semi(p) + (inst === 'guitare' ? 0 : 0); L.push(shot('inst_' + inst, { v: .8, r: 2 ** (k / 12), t }), shot('inst_marimba', { v: .25, r: 2 ** ((k + 12) / 12), t })) } t += d }
  return { dur: t, stop: () => L.forEach(s => { try { s?.stop() } catch {} }) }
}
