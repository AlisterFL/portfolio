import { infos } from '/quai13/relais.js'
/** Il faut un clic pour avoir le son : on en profite pour prévenir. */
const porte = () => new Promise(ok => { const e = document.querySelector('#load'); if (new URLSearchParams(location.search).has('direct')) return ok(); e.innerHTML = '<h1>Quai 13</h1><p>Pour adultes : sang, humour noir et gros mots.</p><button class="btn" style="position:static;margin-top:40px;font-size:60px;padding:26px 60px">Ouvrir les portes</button>'; e.querySelector('button').onclick = () => { document.documentElement.requestFullscreen?.().catch(() => {}); ok() } })
// Quai 13 — déroulé et épreuves. Le moteur (réseau, bulles, chronos) est dans moteur.js, les lieux dans decors.js.
import { h, esc, shuffle, pick, rnd, clamp, anim, OPT } from '/quai13/lib.js'
import { loaded } from '/quai13/world.js'
import { veilleur, hautparleur } from '/quai13/decors.js'
import { sfx, music, ambiance } from '/quai13/sound.js'
import { FORMES, contour, biscuit } from '/quai13/data/formes.js'
import { dossard } from '/quai13/avatar.js'
import { amoche, hasard } from '/quai13/plaies.js'
import { mutile, arrache } from '/quai13/membres.js'
import { gerbe, ecran, blesse, meurt, traine, ecrase } from '/quai13/sang.js'
import { ticket } from '/quai13/ticket.js'
import { theme, piste, silence, prepare, comptine, tourneA, regle as regleSon } from '/quai13/musiques.js'
import { vanne } from '/quai13/data/blagues.js'
import { TUTOS, anime } from '/quai13/tutos.js'
import { $, G, UI, FX, LAB, W, players, byId, online, view, net, tray, params, vite, demarre, ecoute, nouveauRid, ridCourant, Ctx, dit, confetti, waitNext } from '/quai13/moteur.js'

const PI = Math.PI, auto = params.has('auto') // ?auto=9 : la partie se lance et avance toute seule (tests)
// Survivants minimum après le soleil, les biscuits, la corde à sauter, les dalles, Jacques a dit et les chaises : il doit rester assez de monde pour la corde (5 ou 6), puis la marelle (3 ou 4) et le duel final (2).
const MINI = { 4: [3, 3, 3, 3, 3, 3], 5: [4, 3, 3, 3, 3, 3], 6: [5, 4, 3, 3, 3, 3], 7: [6, 5, 5, 4, 4, 4], 8: [7, 6, 6, 5, 5, 5], 9: [8, 7, 6, 5, 5, 5], 10: [9, 8, 7, 6, 6, 6] }
let urls = [], urlI = 0
// Deux façons de jouer : « elimination » (les morts sont sortis) ou « tous » (les morts reviennent, tout le monde joue à tout)
let mode = params.get('mode') || localStorage.modeQuai || 'elimination'; const tous = () => mode === 'tous', mots = n => s1(n, tous() ? 'mort' : 'éliminé')

// ---------- état ----------
let S = new Map(), sortis = [], mini = [], exempts = new Set(), decisif = false // decisif : marelle et duel final, on n'y revient plus à la vie. S : id -> { vie, bons } ; sortis : du premier éliminé au dernier
const nom = id => byId.get(id)?.name || '?', la = id => S.has(id) && byId.has(id)
const vivants = () => [...S].filter(([id, s]) => s.vie && byId.has(id)).map(([id]) => id)
const J = ids => ids.map(id => byId.get(id)).filter(Boolean), autres = ids => players.filter(p => !ids.includes(p.id)).map(p => p.id)
const et = id => LAB.querySelector(`[data-ok="${id}"]`), note = (id, t) => { const e = et(id)?.querySelector('small'); if (e && e.textContent !== String(t)) e.textContent = t }
const plaque = (c, p, id, dy, k = '') => c.label(p, `<div class="et ${k}" data-ok="${id}">${esc(nom(id))}<small></small></div>`, dy)
const liste = ids => { const L = ids.map(nom); return L.length > 4 ? `${L.length} joueurs` : L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L.at(-1) : L[0] || '' }
/** Les dégâts d'un joueur : plaies, puis membres perdus. La partie courte va deux fois plus vite. */
const cote = id => hasard('bras' + id)() < .5 ? 'G' : 'D', palier = (id, plus = 0) => ((S.get(id)?.morts || 0) + plus) * (court ? 2 : 1), abime = (p, id) => { p.joueur = id; return mutile(amoche(p, id, S.get(id)?.morts || 0), palier(id), cote(id)) }
const attends = (c, title, emoji, sub, to) => c.phones({ title, emoji, sub }, to), perso = (id, o) => abime(W.perso(byId.get(id).avatar, o), id)
const s1 = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`

// ---------- le haut-parleur ----------
let passe = false, suivant = null
const voix = (c, o) => c.hote = hautparleur(W, o)
/** Il donne une réplique ; on attend le temps de la lire (Espace ou S pour passer). */
async function parle(c, k, vars = {}) {
  const t = vanne(k, vars); if (!t || passe) return; c.hote.play(); dit(c.hote, t)
  await c._p(ok => { const x = setTimeout(ok, (1400 + t.length * 48) * vite); suivant = ok; ecoute({ next: ok }); return () => { clearTimeout(x); suivant = null; ecoute({ next: null }) } })
}
const lance = (c, k, v) => { const t = vanne(k, v); if (t && c.hote) { c.hote.play(); dit(c.hote, t) } }
const scene = (c, n, o) => { silence(); c.clear(); LAB.innerHTML = ''; W.haut = 20; tray(false); return W.env(n, o) }

// ---------- lumières et tension ----------
const signal = () => sfx.whoosh({ v: .5 }) // court et léger : la longue corne grave a été retirée à sa demande
/** Règle la lumière générale : k = 1 normale, 0 noir complet. */
function lumiere(k, ms = 250) { const l = W.lamp, s = l.base ||= {}; if (s.nom !== W.root.children[0]) Object.assign(s, { nom: W.root.children[0], sun: l.sun.intensity, hemi: l.hemi.intensity, env: W.scene.environmentIntensity, k: 1 }); const a = s.k; s.k = k; const mets = q => { l.sun.intensity = s.sun * q; l.hemi.intensity = s.hemi * q; W.scene.environmentIntensity = s.env * q }; return ms ? W.anim(ms, q => mets(a + (k - a) * q)) : mets(k) }
/** Panne de courant : tout s'éteint, ça clignote, ça revient. */
async function coupure(c) { sfx.tick({ v: .6 }); lumiere(.05, 0); await c.wait(420); for (const [k, t] of [[.7, 70], [.05, 160], [.8, 60], [.1, 120]]) { lumiere(k, 0); await c.wait(t) } lumiere(1, 200) }
/** Battements de cœur quand il reste peu de monde ; le bord de l'écran rougit. */
function coeur(c, per = 1.05) { const e = c.add('<div class="coeur"></div>'); let t = 0, b = 0; W.tick(d => { t += d; if (t > per) { t = 0; b = 0; sfx.stomp({ v: .5, r: .55 }) } else if (!b && t > .2) { b = 1; sfx.stomp({ v: .32, r: .48 }) } e.style.opacity = .25 + .6 * Math.max(0, 1 - t / .5) }) }

/** Un garde vise un joueur et tire : éclair, trait de feu, le joueur part en arrière et reste au sol. */
async function abat(v, p, { recul = 1, sort = 0 } = {}) {
  const a = v.position, dx = p.position.x - a.x, dz = p.position.z - a.z, L = Math.hypot(dx, dz) || 1; p.visage('panique'); v.vise(true); sfx.creak({ v: .5, r: 1.5 }); await W.to(v, { ry: Math.atan2(dx, dz) }, 200); await W.anim(170, () => {}); if (!v.parent) return
  window.tirs = (window.tirs || 0) + 1; const N = v.arme.rafale, ux = dx / L, uz = dz / L, x0 = p.position.x, z0 = p.position.z
  for (let i = 0; i < N; i++) { // une balle, ou toute une rafale : le corps tressaute à chaque impact
    v.arme.feu(); sfx.boum(N > 1 ? { v: .75, r: rnd(1.9, 2.2) } : { v: 1, r: 1.45 }); W.shake = N > 1 ? .16 : .3; const A = v.arme.bouche(), B = p.position.clone(); B.y += rnd(.65, 1.15); const d = B.clone().sub(A), t = W.mesh(new W.Tube(.03, .03, d.length(), 8), new W.Uni({ color: '#ffd36a', transparent: true, toneMapped: false }), { cast: false }); t.position.copy(A).addScaledVector(d, .5); t.quaternion.setFromUnitVectors(new W.V3(0, 1, 0), d.normalize()); W.anim(110, k => { t.material.opacity = 1 - k }).then(() => t.removeFromParent())
    sfx.squish({ v: N > 1 ? .6 : 1, r: rnd(.85, 1.2) }); blesse(p); if (i === N - 1 && p.joueur && tous()) arrache(p, palier(p.joueur, 1), cote(p.joueur)); gerbe(B, { n: N > 1 ? 18 : 70, vx: ux * 4.5, vz: uz * 4.5, haut: 4.2, large: 1.6, morceaux: N > 1 ? 1 : 6 }); if (!i || i === N - 1) gerbe(B, { n: 14, vx: -ux * 2, vz: -uz * 2, haut: 3, large: 1.2 })
    if (N > 1) { p.position.set(x0 + ux * .06 * i, p.position.y, z0 + uz * .06 * i); p.rotation.z = rnd(-.22, .22); p.rotation.y = rnd(-.35, .35); if (i < N - 1) { await W.anim(82, () => {}); if (!p.parent) return } } }
  ecran(6)
  p.play('fall'); await W.to(p, { x: p.position.x + dx / L * recul, z: p.position.z + dz / L * recul, y: .3, ry: 0, rz: dx > 0 ? -PI / 2 : PI / 2, arc: .9 }, 480, 'out'); if (!p.parent) return; sfx.thud(); sfx.squish({ v: .6, r: 1.2 }); meurt(p); W.anim(500, () => {}).then(() => v.vise(false)); if (sort) W.anim(sort, () => {}).then(() => { if (p.parent) { sfx.slide({ v: .5, r: .7 }); traine(p, { x: p.position.x < 0 ? -13 : 13 }, 1100) } })
}

/** Deux gardes viennent ramasser un corps : ils se penchent, le soulèvent par la tête et les pieds, et l'emportent hors de l'écran (sens = -1 ou 1). */
async function ramasse(c, gardes, p, sens, { retour = true, q: Q = 1 } = {}) {
  const o = p.position, tete = p.rotation.z > 0 ? -1 : 1, cx = o.x + tete * 1 * p.scale.x, z = o.z, [a, b] = [...gardes].sort((u, v) => u.position.x - v.position.x), chez = [a, b].map(v => ({ x: v.position.x, z: v.position.z, ry: v.rotation.y })), k = a.scale.x
  for (const [v, s] of [[a, -1], [b, 1]]) { v.vise(false); v.rotation.y = cx + s * 1.7 * k > v.position.x ? PI / 2 : -PI / 2; W.to(v, { x: cx + s * 1.7 * k, z }, 700 * Q) } await W.anim(720 * Q, () => {}); if (!p.parent) return
  a.porte(true); b.porte(true); W.to(a, { ry: PI / 2, rz: -.5 }, 260 * Q); W.to(b, { ry: -PI / 2, rz: .5 }, 260 * Q); sfx.creak({ v: .5, r: .8 }); await W.anim(330 * Q, () => {})
  sfx.squish({ v: .7, r: .8 }); W.to(a, { rz: 0 }, 430 * Q); W.to(b, { rz: 0 }, 430 * Q); W.to(p, { x: cx - tete * 1 * p.scale.x, y: 1.38 * k }, 430 * Q); const v3 = new W.V3(); let t = 0, lx = o.x, n = 0
  const stop = W.tick(d => { t += d; if (!p.parent) return stop(); p.rotation.x = Math.sin(t * 7) * .09; if (t > n * .13) { n++; p.bones.buste.getWorldPosition(v3); v3.y -= .15; gerbe(v3, { n: 1, haut: .3, large: .25, gros: .07 }) } })
  await W.anim(520 * Q, () => {}); const D = sens * 15 - cx; const part = Promise.all([a, b, p].map(q => W.to(q, { x: q.position.x + D }, 1900 * Q, 'in'))); for (let i = 0; i < 6; i++) W.anim(i * 300 * Q + 1, () => {}).then(() => sfx.stomp({ v: .3, r: 1.3 })); await part; await c.wait(20); stop(); p.visible = false; a.porte(false); b.porte(false)
  if (retour) [a, b].forEach((v, i) => { v.rotation.y = v.position.x > chez[i].x ? -PI / 2 : PI / 2; W.to(v, { x: chez[i].x, z: chez[i].z }, 900, 'out').then(() => { v.rotation.y = chez[i].ry }) })
}

/** Fin d'une épreuve : les gardes emportent les corps un par un, là où ils sont tombés. On ne les revoit plus ensuite. */
async function nettoie(c, gardes, corps) {
  const L = corps.filter(p => p?.parent && p.visible).sort((a, b) => b.position.z - a.position.z || a.position.x - b.position.x), q = L.length > 3 ? .55 : L.length > 1 ? .7 : .9, [a, b] = [...gardes].sort((u, v) => u.position.x - v.position.x); if (!L.length) return
  for (const [i, p] of L.entries()) { if (i) { a.position.set(-10, 0, p.position.z); b.position.set(10, 0, p.position.z) } await ramasse(c, gardes, p, p.position.x < 0 ? -1 : 1, { retour: false, q }) } await c.wait(250)
}

// ---------- le hangar : les survivants alignés sous le compteur ----------
function hangar(c, ids = vivants()) {
  const d = scene(c, 'hangar'), P = new Map(), n = ids.length, k = n > 5 ? Math.ceil(n / 2) : n; W.view([0, 4.2, 14.6], [0, 3.5, 0]); d.c.mets(ids.length)
  ids.forEach((id, i) => { const r = i < k ? 0 : 1, m = r ? n - k : k, p = perso(id, { x: ((r ? i - k : i) - (m - 1) / 2) * 1.75, z: r ? 3.2 : .9, s: 1.05 }); P.set(id, p); plaque(c, p, id, 2.2); W.tick(t => { if (p.state === 'idle' && Math.random() < t * .07) p.play(pick(['think', 'sad']), rnd(1.2, 2.2)) }) })
  d.V = [-6.3, 6.3].map(x => veilleur(W, { x, z: 1, ry: -Math.sign(x) * .5 })); voix(c, { x: -4.9, z: 2.4 }); d.P = P; d.place = new Map([...P].map(([id, p]) => [id, p.position.clone()])); return d
}
/** Bilan : les éliminés sortent un par un, le compteur baisse. */
async function bilan(c, morts, paris) {
  const avant = vivants(), gain = id => morts.includes(id) ? morts.indexOf(id) : morts.length, d = hangar(c, avant); music('mystere'); const revient = tous() && !decisif; c.question(revient && avant.length - morts.length === 1 ? `Seul survivant : ${nom(avant.find(id => !morts.includes(id)))} !` : morts.length ? mots(morts.length) + (morts.length > 4 ? ' !' : ` : ${liste(morts)}`) : tous() ? 'Aucun mort !' : 'Aucun éliminé !')
  for (const [id, a] of paris || []) if (S.has(id) && morts.includes(a.v)) S.get(id).bons++
  if (tous()) for (const id of avant) { const s = S.get(id); s.pts += gain(id); if (morts.includes(id)) s.morts++ } // un point par joueur mort avant toi
  const rang = [...avant].sort((a, b) => S.get(b).pts - S.get(a).pts), pt = id => Math.floor(S.get(id).pts)
  for (const id of avant) view({ type: 'result', ok: !morts.includes(id), pts: revient ? gain(id) : null, total: revient ? `${s1(pt(id), 'point')} · ${rang.indexOf(id) ? rang.indexOf(id) + 1 + 'e' : '1er'} sur ${avant.length}` : '', text: morts.includes(id) ? (revient ? 'Mort ! Mais tu reviens.' : 'Éliminé !') : 'Toujours debout !', blague: morts.includes(id) && !revient ? 'Avant chaque épreuve, parie sur le prochain éliminé.' : '' }, [id])
  // les corps ont déjà été emportés pendant l'épreuve : ici, il ne reste que des places vides et le compteur qui descend
  for (const id of morts) { d.P.get(id).visible = false; const e = et(id); if (e) W.unlabel(e) }
  await c.wait(900); let n = avant.length; if (morts.length) { signal(); await c.wait(700) }
  for (const id of morts) { if (!revient) { S.get(id).vie = false; sortis.push(id) } sfx.glas(); W.shake = .15; d.c.mets(--n); await c.wait(morts.length > 3 ? 420 : 700) } await c.wait(700)
  if (revient && morts.length) { // recousus : les portes s'ouvrent, ils reviennent prendre leur place
    c.question('Et tout le monde revient à la vie !'); W.view([0, 4.2, 14.6], [0, 3.2, 0], 500); d.ouvre(true, 600); sfx.creak({ v: .8, r: .8 }); await c.wait(650)
    for (const id of morts) { const p = d.P.get(id), q = d.place.get(id); p.position.set(0, 0, -5.2); p.rotation.set(0, 0, 0); p.visible = true; abime(p, id); p.visage(); p.play('run'); sfx.boing({ v: .5 }); W.to(p, { z: -2 }, 380).then(() => W.to(p, { x: q.x, z: q.z }, 480)).then(() => { p.position.copy(q); p.rotation.set(0, 0, 0); p.play('cheer', 1.6); plaque(c, p, id, 2.2) }); d.c.mets(++n); await c.wait(morts.length > 3 ? 260 : 480) } await W.anim(1000, () => {}); d.ouvre(false, 500) }
  await parle(c, morts.length ? revient ? 'revient' : 'dehors' : 'aucun'); await c.wait(300)
  if (revient) { // le classement à points, après chaque épreuve
    c.question(null); LAB.innerHTML = ''; W.labels.clear(); const e = c.add(`<div class="tableau"><h1>Classement</h1><div>${rang.map((id, i) => `<p class="${i < 2 ? 'top' : ''}"><b>${i + 1}</b><span>${esc(nom(id))}</span><i>${morts.includes(id) ? '☠ ' : '🏆 '}+${gain(id)}</i><em>${s1(pt(id), 'pt')}</em></p>`).join('')}</div></div>`)
    ;[...e.querySelectorAll('p')].forEach((x, i) => x.animate([{ transform: 'translateX(-80px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, delay: i * 70, fill: 'backwards' })); sfx.coin(); await c.wait(6000); e.remove() }
}
/** Présentation d'une épreuve : les règles en trois images animées ; pendant ce temps, les éliminés parient. Espace ou S pour passer. */
async function carton(c, k, titre, emoji, max) {
  await c.wait(2300); if (c.hote?.bulle) { W.unlabel(c.hote.bulle); c.hote.bulle = null }
  G.innerHTML = ''; c.question(null); await coupure(c); signal(); const T = TUTOS[k], e = c.add(`<div class="carton tuto panel"><small>${typeof max === 'string' ? max : tous() ? 'Le dernier debout gagne' : max ? mots(max) + ' au maximum' : 'Le perdant est éliminé'}</small><h1>${esc(titre)}</h1><div class="cases">${T.map(([l, g]) => `<figure class="${g}"><div></div><figcaption>${esc(l)}</figcaption></figure>`).join('')}</div></div>`), F = [...e.querySelectorAll('figure')], stop = anime(F.map(f => f.firstChild), k); anim(e, [{ transform: 'translateY(1100px)' }, { transform: 'none' }], 450)
  const V = vivants(), K = [...S.keys()].filter(id => la(id) && !V.includes(id)); view({ type: 'tuto', k, title: titre }, autres(K))
  const montre = async () => { for (const f of F) { f.classList.add('la'); sfx.pop(); if (await c._p(ok => { const x = setTimeout(() => ok(0), 2900 * vite); ecoute({ next: () => ok(1) }); return () => { clearTimeout(x); ecoute({ next: null }) } })) break } F.forEach(f => f.classList.add('la')); await c.wait(2600) }
  const [r] = await Promise.all([K.length ? c.ask({ type: 'choice', q: 'Qui sera éliminé ?', two: true, options: V.map((id, i) => ({ label: nom(id), avatar: byId.get(id).avatar, value: id, color: OPT[i % 8] })) }, { dur: 12, who: J(K), muet: true, timer: false }) : null, montre()])
  anim(e, [{ transform: 'none' }, { transform: 'translateY(1100px)' }], 300).then(() => { stop(); e.remove() }); attends(c, titre, emoji, 'Prépare-toi…', V); await c.wait(350); if (vivants().length < 5) coeur(c, vivants().length < 3 ? .85 : 1.1); return r
}
// En mode « tous », chaque épreuve se rejoue en manches jusqu'au dernier debout.
const places = n => n < 4 ? 1 : Math.ceil(n / 2)
const annonce = async (c, t, sous = '') => { signal(); if (sous) c.question(sous); await c.banner(t, 1700) }
/** Fait exécuter plusieurs joueurs : chaque garde s'occupe de son côté, en même temps. */
async function execute(c, gardes, L, o = { recul: .5 }) { const F = [0, 1].map(() => Promise.resolve()); for (const p of L) { const k = p.position.x > 0 ? 1 : 0; F[k] = F[k].then(() => p.parent && abat(gardes[k], p, o)).then(() => W.anim(200, () => {})) } await Promise.all(F) }
/** Aligne des joueurs avec leur prénom. */
function rangee(c, L, { z = 1.6, s = .95, max = 1.75 } = {}) { const n = L.length, pas = Math.min(max, 12.8 / n), P = new Map(); L.forEach((id, i) => { const p = perso(id, { x: (i - (n - 1) / 2) * pas, z, s }); P.set(id, p); plaque(c, p, id, 2 + (n > 6 ? i % 2 : 0) * .5) }); return P }

// ---------- 1, 2, 3, soleil ----------
async function soleil(c) { // cinq secondes d'essai, puis deux vies chacun. En mode « tous », on recommence avec moins de places jusqu'au dernier debout
  const T = tous(), N = vivants().length, garder = T ? 1 : Math.max(3, Math.ceil(N / 3)), morts = []; let L = vivants(), paris = null
  for (let r = 0; ; r++) { const R = await traversee(c, L, r, garder); paris ||= R.paris; morts.push(...R.morts); L = L.filter(id => !morts.includes(id)); if (!T || L.length <= 1) return [paris, morts] }
}
/** Cale la tête de la poupée sur le son : on demande un mot, et l'action part à l'instant où il s'entend. Sans vidéo, tout part aussitôt. */
function souffleur() {
  let att = null, verif = null, rates = 0, deja = false; const o = { get mots() { return comptine.mots && rates < 2 }, get occupe() { return !!att },
    demande(q, f) { if (!o.mots) return f(false); if (!deja) music(null); const pret = comptine.mot(q); att = { q, f, t: 0, pret, max: deja ? .9 : 3 } } }
  const rate = () => { rates++; comptine.coupe(); if (rates > 1) music('mystere') }
  o.stop = W.tick(dt => { comptine.suit()
    if (verif !== null) { verif += dt; if (comptine.entendu || comptine.libre) { verif = null; rates = 0 } else if (verif > 1) { verif = null; rate() } }
    if (!att) return; att.t += dt; const la = att.pret ? att.t >= .07 : comptine.entendu; if (!la && att.t < att.max) return // vidéo déjà en place : le mot sort 0,08 s après la demande, la tête part avec lui (YouTube, lui, prévient trop tard)
    const { q, f, t, pret } = att; att = null; if (la) { deja = true; if (pret) verif = 0 } else rate(); (window.calage ||= []).push([q, la, +t.toFixed(2), Date.now()]); f(la) }); return o
}
/** Cinq secondes pour essayer le bouton, sans danger : on court, « Soleil ! », on lâche, puis tout le monde revient au départ. */
async function essaiSoleil(c, d, V, M, S0, { avance, bouge }) {
  const DUR = 5, ROUGE = 2, VERT = 4.2, e = c.add('<div class="essai"><b class="outline">ESSAI</b><i></i><p class="outline"></p></div>'), [, n, mot] = e.children, dit = (t, k) => { mot.textContent = t; mot.style.color = k || '' }; c.question('Reste appuyé pour courir !'); signal(); n.textContent = DUR
  let t = 0, parti = false, attente = 0, etat = 0, sec = DUR, rougeA = 99; const rate = new Set(), couru = new Set()
  const stop = W.tick(dt => {
    if (!parti) { attente += dt; if (attente >= 0 && (couru.size || attente > 5)) { attente = -1e9; S0.demande('vert', () => { parti = true }) } return } // les cinq secondes partent au premier doigt posé
    if (S0.occupe) return; t += dt; const r = Math.max(0, Math.ceil(DUR - t)); if (r !== sec) { n.textContent = sec = r; sfx.tick() }
    const v = t < ROUGE ? 1 + Math.floor(t / ROUGE * 3) : t < VERT ? 4 : 5
    if (v !== etat) { etat = v; window.feu = v === 5 ? 0 : v; if (v < 4) { dit('1… 2… 3…'.split(' ').slice(0, v).join(' ')); sfx.stomp({ v: .35, r: .8 + v * .15 }) } else if (v === 4) { window.feu = 3; S0.demande('rouge', son => { window.feu = 4; rougeA = t; dit('SOLEIL !', '#ff6a4a'); c.question('Lâche le bouton !'); sfx.creak({ v: son ? .3 : .9 }); if (!son) sfx.bip(); d.v.regarde(true); d.l.intensity = 90 }) } else { S0.demande('vert', () => { dit(''); d.v.regarde(false); d.l.intensity = 0 }); c.question(rate.size ? `Trop tard : ${liste([...rate])}` : 'Tout le monde a compris !') } }
    for (const [id, m] of M) { const court = m.on && !rate.has(id); if (court) { avance(m, dt); if (m.p.state !== 'run') m.p.play('run') } else if (m.p.state === 'run') m.p.play('idle')
      if (etat === 4 && t > rougeA + 1.05 && court) { rate.add(id); note(id, 'Raté !'); et(id)?.classList.add('non'); m.p.visage('panique', 1.6); sfx.stun({ v: .5 }) }
      if (etat === 5 && !m.vu) { m.vu = 1; if (!rate.has(id)) { note(id, couru.has(id) ? 'Bien !' : 'Appuie !'); if (couru.has(id)) et(id)?.classList.add('ok') } } }
  })
  await c.ask({ type: 'hold', q: 'ESSAI : lâche à « Soleil ! »', label: 'COURIR', emoji: '🏃' }, { dur: 12, who: J(V), early: false, timer: false, live: (id, v) => { const m = M.get(id); if (m) { m.on = v ? 1 : 0; if (v) couru.add(id) } }, until: () => t >= DUR })
  stop(); window.feu = 0; d.v.regarde(false); d.l.intensity = 0; attends(c, 'Fini l’essai !', '💀', 'Maintenant, on meurt pour de vrai.', V); for (const m of M.values()) { m.on = 0; m.p.play('idle') } await c.wait(1300); e.remove()
  for (const [id, m] of M) { note(id, ''); et(id)?.classList.remove('ok', 'non'); const a = m.d; W.anim(600, q => { m.d = a * (1 - q); bouge(m); m.p.rotation.y = PI }) } await c.wait(700); await annonce(c, 'Ça compte !', 'Deux vies chacun.')
}
async function traversee(c, V, manche, garder) {
  const d = scene(c, 'quai'), N = V.length, max = Math.max(0, N - garder), nb = manche ? N < 5 ? 1 : Math.ceil(N / 2.5) : N, DEP = 5.3, ARR = -1.9; W.view([0, 8, 16.2], [0, 2.5, 0]); music('mystere'); voix(c, { x: 7.6, z: -2.6 }); W.mesh(new W.Boite(13.6, .03, .22), '#e8601c', { y: .03, z: ARR + .35, cast: false }) // ils courent vers la poupée, chacun dans son couloir, sur toute la largeur
  const M = new Map(V.map((id, i) => { const x0 = N > 1 ? (i / (N - 1) - .5) * 10.6 : 0, z = DEP - (i % 2) * .45, p = perso(id, { x: x0, z, s: .85, ry: PI }); c.label(p, `<div class="et petit" data-ok="${id}">${esc(nom(id))}<small></small></div>`, 1.8); return [id, { p, on: 0, x0, z, d: 0, a: rnd(.22, .48), f: rnd(1.3, 2.3), o: rnd(0, 6.28), fin: 0, pris: false, vies: manche ? 1 : 2, puni: -1 }] })), morts = []
  const tirs = [], coeurs = (id, m) => note(id, manche ? '' : '❤️'.repeat(m.vies)); for (const [id, m] of M) { m.k = Math.sin(m.o); coeurs(id, m) } // le zigzag part de zéro
  const bouge = m => { m.p.position.z = m.z - m.d; m.p.position.x = clamp(m.x0 + (Math.sin(m.o + m.d * m.f) - m.k) * m.a, -5.6, 5.6) }, VIT = .6 + Math.min(3, manche) * .1
  const avance = (m, dt) => { const x = m.p.position.x, z = m.p.position.z; m.d += dt * VIT; bouge(m); const cap = Math.atan2(m.p.position.x - x, m.p.position.z - z); m.p.rotation.y += Math.atan2(Math.sin(cap - m.p.rotation.y), Math.cos(cap - m.p.rotation.y)) * Math.min(1, dt * 8) }
  let paris = null; if (!manche) { lance(c, 'soleil'); paris = await carton(c, 'soleil', '1, 2, 3, soleil', '🔦', 0) } else { attends(c, `Manche ${manche + 1}`, '🔦', nb > 1 ? `Seulement ${nb} places à l’arrivée !` : 'Une seule place à l’arrivée !', V); await annonce(c, `Manche ${manche + 1}`, nb > 1 ? `Seulement ${nb} places à l’arrivée !` : 'Une seule place à l’arrivée !') }
  const S0 = souffleur(); if (!manche) await essaiSoleil(c, d, V, M, S0, { avance, bouge })
  for (const [id, m] of M) coeurs(id, m)
  const mot = c.add('<div class="grand outline" style="position:absolute;left:0;width:760px;top:190px;text-align:center;white-space:nowrap"></div>'), but = manche ? nb > 1 ? `${nb} places à l’arrivée : fonce !` : 'Le premier arrivé survit !' : 'Traverse le quai avant la fin du temps !'; c.question(manche ? but : 'Deux vies chacun. Traverse le quai !')
  let chant = comptine.prete && !comptine.mots, muet = 0; if (chant) music(null) // le bruitage remplace la musique
  let etat = 0, reste = .6, garde = 0, dit3 = 0, lampe = 0, tour = 0; const DUR = manche ? 45 : 75, debout = () => [...M.values()].filter(m => !m.pris), arrives = () => debout().filter(m => m.fin).length
  const fini = () => debout().every(m => m.fin) || arrives() >= nb && nb < N || tous() && debout().length <= 1
  const stop = W.tick(dt => {
    reste -= dt
    // le temps de réagir : large au début (télé, wifi, réflexes), puis de plus en plus court
    const rouge = son => { etat = 4; tour++; garde = manche ? Math.max(.6, .8 - manche * .05) : Math.max(.7, 1.05 - tour * .05); reste = garde + rnd(1.5, 2.3); mot.textContent = 'SOLEIL !'; mot.style.color = '#ff6a4a'; sfx.creak({ v: chant || son ? .3 : .9 }); if (!chant && !son) sfx.bip(); d.v.regarde(true) }
    const vert = () => { etat = 1; mot.textContent = '1…'; mot.style.color = ''; d.v.regarde(false); sfx.stomp({ v: .3, r: .95 }); dit3 = reste = tour ? rnd(.45, 1.05) : 1; if (tour === 1) c.question(but) }
    if (chant && etat < 4) { // la poupée suit le bruitage : elle se retourne quand la phrase finit
      if (etat === 0 && reste < 0) { etat = 1; muet = 0; comptine.joue(tour ? [1, 1.25, 1.5, 1.75][Math.random() * 4 | 0] : 1) }
      else if (etat) { const t = comptine.temps(), T = tourneA(); if (t < 0) { muet += dt; if (muet > 2.5) { chant = false; comptine.coupe(); music('mystere'); etat = 0; reste = .3; mot.textContent = '' } } else { etat = Math.min(3, 1 + Math.floor(t / T * 3)); mot.textContent = '1… 2… 3…'.split(' ').slice(0, etat).join(' '); if (t >= T) rouge() } }
    } else if (S0.occupe) { /* le mot part dans un instant */ } else if (reste < 0 && S0.mots) { // green light : elle se détourne ; red light : elle se retourne
      if (etat === 0 || etat === 4) { S0.demande('vert', vert) } else if (etat < 3) { etat++; mot.textContent = '1… 2… 3…'.split(' ').slice(0, etat).join(' '); sfx.stomp({ v: .3, r: .8 + etat * .15 }); reste = etat === 3 ? rnd(.3, 1.3) : dit3 } else if (comptine.libre) S0.demande('rouge', rouge)
    } else if (reste < 0) { if (etat < 3) { etat++; mot.textContent = '1… 2… 3…'.split(' ').slice(0, etat).join(' '); sfx.stomp({ v: .35, r: .8 + etat * .15 }); if (etat === 1) dit3 = tour ? rnd(.45, 1.05) : 1; reste = etat === 3 ? rnd(.4, .9) : dit3 } else if (etat === 3) rouge(); else { if (chant) comptine.coupe(); etat = 0; reste = .5; mot.textContent = ''; mot.style.color = ''; d.v.regarde(false); if (tour === 1) c.question(but) } }
    window.feu = etat; lampe += ((etat === 4 ? 1 : 0) - lampe) * Math.min(1, dt * 12); d.l.intensity = lampe * 90; garde -= dt
    for (const [id, m] of M) { if (m.fin || m.pris) continue
      const fige = etat === 4 && m.puni === tour
      if (m.on && !fige) { avance(m, dt); if (m.p.state !== 'run') m.p.play('run'); if (m.p.position.z <= ARR && arrives() < nb) { m.fin = 1; m.p.play('cheer', 2); m.p.rotation.y = 0; et(id)?.classList.add('ok'); note(id, ''); sfx.good({ v: .5 }); continue } } else if (m.p.state === 'run') m.p.play('idle')
      if (!(etat === 4 && garde < 0 && m.on) || fige) continue; m.puni = tour; const k = M.size && m.x0 > 0 ? 1 : 0
      if (m.vies > 1 || morts.length >= max) { m.vies = Math.max(1, m.vies - 1); coeurs(id, m); d.gardes[k].arme.feu(); sfx.boum({ v: .7, r: 1.7 }); W.shake = .15; m.p.visage('panique', 1.6); m.d = Math.max(0, m.d - 1.2); W.anim(260, q => { if (!m.pris) m.p.position.z = m.z - m.d - (1 - q) * 1.2 }) } // tir de sommation : une vie en moins, on recule
      else { m.pris = true; note(id, ''); morts.push(id); et(id)?.classList.add('non'); sfx.stun(); W.shake = .25; m.p.play('idle'); tirs.push(abat(d.gardes[k], m.p, { recul: .5 })); lance(c, 'soleilPris', { nom: nom(id) }); attends(c, 'Tu es mort.', '💀', 'Regarde les autres trembler.', [id]) } }
  })
  await c.ask({ type: 'hold', q: 'Lâche à « Soleil ! »', label: 'COURIR', emoji: '🏃' }, { dur: DUR, who: J(V), early: false, live: (id, v) => { const m = M.get(id); if (m) m.on = v ? 1 : 0 }, until: fini }); stop(); S0.stop(); window.feu = 0; comptine.coupe(); mot.remove(); attends(c, 'La course est finie', '🔦', 'Regarde la télé', V)
  const tard = V.filter(id => !M.get(id).fin && !M.get(id).pris).sort((a, b) => M.get(a).d - M.get(b).d), lents = tard.slice(0, Math.max(0, max - morts.length)); morts.push(...lents); for (const id of morts) et(id)?.classList.add('non')
  sfx.whistle(); if (lents.length) { c.question('Trop lents ! Les gardes terminent.'); await c.wait(1000); await execute(c, d.gardes, lents.map(id => M.get(id).p)) } await c.wait(500); await Promise.all(tirs)
  const G1 = V.filter(id => !morts.includes(id)); if (tous() && G1.length > 1) { c.question(`${G1.length} survivants : on recommence !`); G1.forEach(id => M.get(id).p.play('cheer', 2)); await c.wait(2400); await lumiere(.05, 350); lumiere(1, 0); return { paris, morts } }
  // le tableau final : tout le quai, les morts au sol et les gagnants debout
  await c.wait(400); LAB.innerHTML = ''; W.labels.clear(); document.querySelectorAll('.eclabousse').forEach(e => e.remove()); d.v.regarde(false); d.l.intensity = 0; lumiere(1, 200); W.view([0, 9.4, 15.4], [0, 1.5, .6], 700); c.question(`${s1(morts.length, 'mort')} · ${s1(G1.length, 'survivant')}`)
  for (const [i, id] of V.entries()) { const m = M.get(id), p = m.p, mort = morts.includes(id), e = c.label(p, `<div class="et final ${mort ? 'non' : 'ok'}" data-ok="${id}">${mort ? '☠ ' : ''}${esc(nom(id))}</div>`, (mort ? .8 : 1.85) + (i % 2) * .62); if (mort) for (const l of W.labels) if (l.o === p) l.dx = p.rotation.z > 0 ? -60 : 60; if (!mort) { p.rotation.y = 0; p.play('cheer', 5) } }
  G1.length ? sfx.fanfare({ v: .7 }) : sfx.trombone({ v: .6 }); await c.wait(5500); return { paris, morts }
}

// ---------- Jacques a dit ----------
const GESTES = [['À gauche', '⬅️'], ['À droite', '➡️'], ['Saute', '⬆️'], ['Accroupi', '⬇️']]
/** Une minute, de plus en plus vite. Une erreur : avertissement ; deux erreurs : un garde tire, sans arrêter le jeu.
 *  En mode « tous », si plusieurs tiennent la minute, seul le meilleur survit (moins d'erreurs, puis le plus rapide). */
async function jacques(c, max) {
  const T = tous(), DUREE = 60, d = scene(c, 'chaufferie'), V = vivants(), morts = []; if (T) max = V.length - 1; W.view([0, 4.4, 13], [0, 2.3, 0]); theme('jacques'); voix(c, { x: -6.6, z: -1.2, s: 1 })
  const P = rangee(c, V, { z: 1.4, s: .98 }), M = new Map(V.map(id => [id, { err: 0, t: 0, n: 0, x: P.get(id).position.x }])), coeurs = id => note(id, '❤️'.repeat(2 - M.get(id).err)); let L = [...V]; V.forEach(coeurs)
  lance(c, 'jacques'); const paris = await carton(c, 'jacques', 'Jacques a dit', '📢', T ? undefined : max), mot = c.add('<div class="ordre"></div>'), mn = c.add(`<div class="minute">${DUREE}</div>`), file = [Promise.resolve(), Promise.resolve()]
  attends(c, 'Écoute bien…', '📢', 'Deux erreurs et tu meurs.', V); c.question('Deux erreurs : tu meurs !'); await c.wait(1800)
  const tue = id => { morts.push(id); et(id)?.remove(); attends(c, 'Tu es mort.', '💀', 'Regarde les autres obéir.', [id]); const k = M.get(id).x > 0 ? 1 : 0, p = P.get(id); file[k] = file[k].then(() => p.parent && abat(d.gardes[k], p, { recul: .6 })) }
  let t = 0, sec = DUREE, dernier = -1; const stop = W.tick(dt => { t += dt; const r = Math.max(0, Math.ceil(DUREE - t)); if (r !== sec) { mn.textContent = sec = r; mn.classList.toggle('vite', r <= 10); if (r <= 10 && r) sfx.tick() } })
  for (let r = 0; t < DUREE && L.length > 1 && morts.length < max; r++) {
    const k = Math.min(1, t / DUREE), dur = 3.6 - 2.2 * k; let g = Math.floor(rnd(0, 4)); if (g === dernier) g = (g + 1) % 4; dernier = g; const vrai = r < 2 || Math.random() < .62, geste = GESTES[g][0].toLowerCase()
    const ordre = vrai ? `Jacques a dit : ${geste} !` : pick([`${GESTES[g][0]} !`, `Vite, ${geste} !`, `Jacqueline a dit : ${geste} !`]); mot.className = 'ordre'; mot.textContent = ordre; anim(mot, [{ transform: 'scale(.6)' }, { transform: 'none' }], 140); c.hote.play(); sfx.bip(); c.question(k < .35 ? 'Deux erreurs : tu meurs !' : k < .7 ? 'Plus vite !' : 'ENCORE PLUS VITE !')
    const ans = await c.ask({ type: 'choice', q: ordre, two: true, options: GESTES.map(([label, emoji], i) => ({ label, emoji, value: i, color: OPT[i] })) }, { dur, who: J(L), muet: true, timer: false, until: el => el > dur + .2 }); mot.classList.add(vrai ? 'vrai' : 'faux'); LAB.querySelectorAll('.ok').forEach(e => e.classList.remove('ok'))
    for (const id of L) { const a = ans.get(id), p = P.get(id), m = M.get(id), x = m.x; if (a) W.to(p, a.v < 2 ? { x: x + (a.v ? .3 : -.3) } : a.v === 2 ? { y: .7 } : { y: -.35 }, 130).then(() => p.parent && !morts.includes(id) && W.to(p, { x, y: 0 }, 200)); if (vrai) { m.t += a?.t ?? dur; m.n++ } }
    const faute = L.filter(id => vrai ? ans.get(id)?.v !== g : ans.has(id)); for (const id of faute) { M.get(id).err++; coeurs(id); et(id)?.classList.add('non'); P.get(id).visage('panique', 1) } vrai && faute.length < L.length ? sfx.good({ v: .4 }) : sfx.stun({ v: .4 })
    let sort = faute.filter(id => M.get(id).err > 1).sort((a, b) => M.get(b).t - M.get(a).t).slice(0, max - morts.length); if (faute.length && !sort.length) c.question(faute.length > 3 ? `${faute.length} erreurs : plus qu’une vie !` : `Attention ${liste(faute)} : plus qu’une vie !`); else if (sort.length) c.question(`Deux erreurs : adieu ${liste(sort)} !`); else c.question(vrai ? 'Bien obéi !' : 'Jacques n’a rien dit !')
    L = L.filter(id => !sort.includes(id)); sort.forEach(tue); await c.wait(1100 - 750 * k); LAB.querySelectorAll('.non').forEach(e => e.classList.remove('non')); mot.textContent = ''; await c.wait(450 - 330 * k)
  }
  stop(); mot.remove(); mn.remove(); sfx.whistle(); await Promise.all(file)
  if (T && L.length > 1) { // la minute est finie : le meilleur reste
    const moy = m => m.t / Math.max(1, m.n), R = [...L].sort((a, b) => M.get(a).err - M.get(b).err || moy(M.get(a)) - moy(M.get(b))); attends(c, 'Terminé !', '⏱️', 'Le meilleur survit…', L); c.question('Terminé ! Seul le meilleur survit…'); for (const id of L) note(id, `${s1(M.get(id).err, 'erreur')} · ${moy(M.get(id)).toFixed(1).replace('.', ',')} s`); await c.wait(3600)
    et(R[0])?.classList.add('ok'); const F = R.slice(1).reverse(); for (const id of F) et(id)?.classList.add('non'); await c.wait(700); F.forEach(tue); L = [R[0]]; await Promise.all(file)
  }
  c.question(L.length === 1 ? `${nom(L[0])} obéit mieux que tout le monde !` : morts.length ? `${s1(L.length, 'survivant')} !` : 'Pas un seul mort !'); L.forEach(id => { P.get(id).play('cheer', 3) }); sfx.fanfare({ v: .6 }); await c.wait(1600); await nettoie(c, d.gardes, morts.map(id => P.get(id))); return [paris, morts]
}

// ---------- les chaises musicales ----------
async function chaises(c, max) {
  const d = scene(c, 'entrepot'), V = vivants(), P = new Map(), morts = []; if (tous()) max = V.length - 1; W.view([0, 7.4, 12.4], [0, .9, .2]); voix(c, { x: -6.4, z: -2, s: 1 }); V.forEach((id, i) => { const p = perso(id, { s: .9 }); P.set(id, { p, a: i / V.length * Math.PI * 2 }); plaque(c, p, id, 1.75, 'petit') })
  let L = [...V], tourne = false, vit = .9, S1 = []; const place = m => { m.p.position.set(Math.cos(m.a) * 4.4, 0, .4 + Math.sin(m.a) * 2.7); m.p.rotation.y = Math.atan2(-Math.sin(m.a) * 4.4, Math.cos(m.a) * 2.7) }; P.forEach(place) // chacun regarde là où il va
  const pose = n => { S1.forEach(g => W.remove(g)); S1 = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, g = W.group({ x: Math.cos(a) * 1.9, z: .4 + Math.sin(a) * 1.15 }); W.mesh(new W.Boite(.72, .55, .72), '#8a6038', { y: .28, parent: g }); W.mesh(new W.Boite(.78, .1, .78), '#e8601c', { y: .58, parent: g }); return g }) }; pose(L.length - 1); W.tick(d => { if (tourne) for (const id of L) { const m = P.get(id); m.a += d * vit; place(m); if (m.p.state !== 'run') m.p.play('run') } })
  lance(c, 'chaises'); const paris = await carton(c, 'chaises', 'Les chaises musicales', '📦', max)
  for (let r = 0; morts.length < max; r++) {
    const ote = tous() && L.length > 5 ? 2 : 1; pose(L.length - ote); c.question(`${s1(L.length - ote, 'caisse')} pour ${L.length} joueurs !`); vit = .9 + Math.min(5, r) * .22; tourne = true; await piste('chaises', r % 2 ? 'action2' : 'accueil'); const stop = rnd(3.5, 9), tot = new Map(), tps = new Map(); let arret = 0; if (L.length < V.length) attends(c, 'Tu es mort.', '👻', 'Regarde la télé', autres(L))
    await c.ask({ type: 'rythme', q: 'Attends que la musique s’arrête…', label: 'ASSIS !', emoji: '📦' }, { dur: 30, who: J(L), early: false, timer: false, live: id => { if (tps.has(id)) return; if (!arret) { tot.set(id, Math.min(3, (tot.get(id) || 0) + 1)); note(id, 'Trop tôt !'); return } tps.set(id, performance.now() - arret + 1000 * (tot.get(id) || 0)); et(id)?.classList.add('ok') }, until: el => { if (!arret && el > stop) { arret = performance.now(); tourne = false; silence(); music(null); sfx.whistle(); c.question('ASSIS !') } return arret && (tps.size >= L.length || performance.now() - arret > 4500) } })
    const T = [...L].sort((a, b) => (tps.get(a) ?? 9e3 + Math.random()) - (tps.get(b) ?? 9e3 + Math.random())), outs = T.slice(-ote).reverse(), libres = [...S1]
    for (const id of T.slice(0, -ote)) { const m = P.get(id); libres.sort((a, b) => a.position.distanceTo(m.p.position) - b.position.distanceTo(m.p.position)); const g = libres.shift(); note(id, ''); et(id).style.visibility = 'hidden'; W.to(m.p, { x: g.position.x, y: .6, z: g.position.z, arc: .6 }, 420).then(() => { m.p.play('idle'); W.to(m.p, { ry: Math.atan2(m.p.position.x, m.p.position.z + 3) }, 200) }) }
    await c.wait(700); for (const out of outs) { et(out)?.classList.add('non'); note(out, 'Pas de place !'); const o = P.get(out).p; o.rotation.y = 0; o.play('sad') } sfx.trombone({ v: .4 }); c.question(`${liste(outs)} ${outs.length > 1 ? 'n’ont' : 'n’a'} pas de caisse !`); lance(c, 'chaisesPris', { nom: nom(outs[0]) }); await c.wait(tous() ? 1500 : 2300); morts.push(...outs); L = L.filter(id => !outs.includes(id)); outs.forEach(id => et(id)?.remove()); const O = outs.map(id => P.get(id).p); await execute(c, d.gardes, O, {}); await c.wait(700); if (tous()) await nettoie(c, d.gardes, O); else { await ramasse(c, d.gardes, O[0], O[0].position.x < 0 ? -1 : 1); await c.wait(900) }
    if (tous()) d.gardes.forEach((v, i) => { v.position.set(i ? 4.2 : -4.2, 0, -3.6); v.rotation.y = i ? -.3 : .3 })
    for (const id of L) { const e = et(id); if (e) { e.classList.remove('ok'); e.style.visibility = '' } note(id, ''); P.get(id).p.position.y = 0; place(P.get(id)) }
  }
  music('mystere'); c.question(L.length > 1 ? `${L.length} joueurs toujours en jeu !` : `${nom(L[0])} garde la dernière caisse !`); L.forEach(id => { const p = P.get(id).p; p.rotation.y = 0; p.play('cheer', 2) }); await c.wait(1800); return [paris, morts]
}

// ---------- les biscuits ----------
async function biscuits(c, max) {
  const T = tous(), morts = []; let L = vivants(), paris = null
  for (let r = 0; ; r++) { const R = await fournee(c, L, r, T ? L.length - 1 : max); paris ||= R[0]; morts.push(...R[1]); L = L.filter(id => !morts.includes(id)); if (!T || L.length <= 1) return [paris, morts] }
}
async function fournee(c, V, manche, max) {
  const N = V.length, nb = tous() ? places(N) : N, d = scene(c, 'cambuse', { n: N }), M = new Map(), sac = [], casses = [], VUE = [[0, 5, 14.6], [0, 1.9, .4]]; W.view(...VUE);
  // deux gardes attendent de chaque côté ; dès qu'un biscuit casse, le plus proche vient tirer pendant que les autres continuent
  const G2 = [-1, 1].map(s => { const v = veilleur(W, { x: s * 8.2, z: 4.6, s: .85, metier: s < 0 ? 'triangle' : 'carre', ry: -s * PI / 2 }); v.file = Promise.resolve(); v.base = s * 8.2; return v }); let enCours = 0
  const tue = id => { const m = M.get(id), q = m.p, k = m.x > 0 ? 1 : 0, v = G2[k], cote = k ? -1 : 1; enCours++; v.reste = (v.reste || 0) + 1; q.visage('panique'); q.play('sad'); v.file = v.file.then(async () => { if (!q.parent) return
    W.to(q, { y: 0, z: 3.4, arc: .7 }, 420); W.view([m.x * .75, 3.6, 11.2], [m.x * .85, 1.2, 2.6], 450); lumiere(.6, 200); v.rotation.y = m.x + cote * 2.3 > v.position.x ? PI / 2 : -PI / 2; await W.to(v, { x: m.x + cote * 2.3, z: 4.7 }, 620); if (!q.parent) return
    await abat(v, q, { recul: Math.min(1.1, Math.max(.35, 6.4 - Math.abs(m.x))) }); if (!q.parent) return; attends(c, 'Tu es mort.', '💀', 'Regarde les autres trembler.', [id]); et(id)?.remove(); await W.anim(900, () => {}); if (!q.parent) return
    if (!--enCours) { W.view(...VUE, 600); lumiere(1, 300) } if (--v.reste) return; v.rotation.y = v.base > v.position.x ? PI / 2 : -PI / 2; await W.to(v, { x: v.base, z: 4.6 }, 480); v.rotation.y = -Math.sign(v.base) * PI / 2 }) }
  music('mystere'); voix(c, { x: -6.7, z: -1.6, s: .95 })
  V.forEach((id, i) => {
    if (!sac.length) sac.push(...shuffle(FORMES)); const x = d.X[i], forme = sac.pop(), P = contour(forme, 80), p = perso(id, { x, y: .7, z: 1, s: .95 }), cv = document.createElement('canvas'); cv.width = cv.height = 480; const t = new W.Toile(cv); t.colorSpace = 'srgb'; const g = W.group({ x, y: .82, z: 2.4, rx: -.75, s: Math.min(1, d.pas * .56) }); W.mesh(new W.Rond(.62, 48), new W.Mat({ map: t, transparent: true, roughness: .6 }), { parent: g, cast: false })
    const m = { p, g, x, forme, fait: 0, casse: 0, fini: 0, mort: false, peint() { biscuit(cv.getContext('2d'), P, k => k < m.fait * 80, m.casse); t.needsUpdate = true } }; m.peint(); M.set(id, m); plaque(c, p, id, 2 + (i % 2) * .5) })
  let paris = null; if (!manche) { lance(c, 'biscuit'); paris = await carton(c, 'biscuits', 'Les biscuits', '🍪', max) } else { attends(c, `Manche ${manche + 1}`, '🍪', 'Un nouveau biscuit arrive…', V); await annonce(c, `Manche ${manche + 1}`, 'Les survivants reprennent du dessert !') } c.question(tous() ? nb > 1 ? `Les ${nb} premiers à finir sont sauvés !` : 'Le premier à finir survit !' : 'Découpe ton biscuit… doucement !'); piste('biscuits', 'mystere')
  await c.ask({ type: 'biscuit' }, { dur: manche ? 40 : 50, who: J(V), per: p => ({ forme: M.get(p.id).forme }), until: () => casses.length >= max || nb < N && V.filter(id => M.get(id).fini).length >= nb || V.every(id => M.get(id).fini || M.get(id).mort), live: (id, v) => {
    const m = M.get(id); if (!m || m.fini || m.mort || !v) return; m.fait = clamp(+v.p || 0, 0, 1); m.casse = clamp(+v.k || 0, 0, 1); m.peint(); note(id, Math.floor(m.fait * 100) + ' %')
    if (m.casse >= 1) { m.mort = true; casses.push(id); note(id, 'Cassé !'); et(id)?.classList.add('non'); sfx.croc(); lance(c, 'biscuitCasse', { nom: nom(id) }); if (casses.length <= max) tue(id) } else if (m.fait >= 1) { if (nb < N && V.filter(x => M.get(x).fini).length >= nb) return; m.fini = 1; note(id, 'Réussi !'); et(id)?.classList.add('ok'); sfx.good({ v: .5 }); m.p.play('cheer', 2) } else if (Math.random() < .1) m.p.play('think', 1) } })
  const tard = casses.length >= max ? [] : V.filter(id => !M.get(id).fini && !M.get(id).mort).sort((a, b) => M.get(a).fait - M.get(b).fait), morts = [...casses, ...tard].slice(0, max); for (const id of morts) et(id)?.classList.add('non')
  for (const id of V) if (!morts.includes(id)) M.get(id).p.play('cheer', 2); attends(c, 'Pose ton téléphone', '🍪', 'Regarde la télé', V.filter(id => !morts.includes(id))); sfx.whistle(); c.question(tous() ? 'Stop ! Les trop lents aussi y passent.' : morts.length >= max ? 'Quota atteint : les autres sont sauvés !' : morts.length ? 'Temps écoulé !' : 'Tous les biscuits sont intacts !'); silence(); music('mystere'); await c.wait(1800)
  for (const id of tard.slice(0, max - Math.min(max, casses.length))) { c.question(`${nom(id)} n’a pas fini son biscuit…`); tue(id); await c.wait(1100) } // trop lents : c'est leur tour
  await Promise.all(G2.map(v => v.file)); if (morts.length) { W.view(...VUE, 600); lance(c, 'biscuitPan'); await c.wait(900); await nettoie(c, G2, morts.map(id => M.get(id).p)) }
  return [paris, morts]
}

// ---------- la corde à sauter ----------
async function saut(c, max) {
  const TT = tous(); if (TT) max = vivants().length - 1
  const d = scene(c, 'amarre'), V = vivants(), N = V.length, pas = Math.min(1.35, 9.6 / Math.max(1, N - 1)), M = new Map(), morts = [], AIR = .46, POSE = .16, TARD = .12, ESSAI = 2; W.view([0, 3.6, 15.4], [0, 1.5, 0]); theme('saut'); voix(c, { x: 0, y: -2.6, z: -5.5, s: 1.1 })
  V.forEach((id, i) => { const p = perso(id, { x: (i - (N - 1) / 2) * pas, z: 0, s: .88 }); plaque(c, p, id, 2 + (i % 2) * .5, 'petit'); M.set(id, { p, saut: -9, mort: false }) }); let k = Math.PI; const repos = W.tick((dt, t) => d.angle(Math.PI + Math.sin(t * 1.5) * .25))
  lance(c, 'saut'); const paris = await carton(c, 'saut', 'La corde à sauter', '⚓', max); repos(); c.question('Deux tours pour s’entraîner…')
  let t = 0, tour = 0, juge = -1, dernier = 0, alea = 1; /* après 12 tours, la cadence devient irrégulière */ const T = () => Math.max(.78, 2 - Math.max(0, tour - ESSAI) * .075) * alea, FIN = TT ? 1e9 : 38, repos2 = () => POSE + (TT ? clamp((tour - 14) * .025, 0, .34) : 0) // la corde tourne ; elle touche les planches quand k passe par 0 (modulo un tour)
  const tombe = id => { const m = M.get(id); m.mort = true; morts.push(id); et(id)?.classList.add('non'); note(id, `${s1(Math.max(0, tour - ESSAI - 1), 'saut')}`); sfx.stun(); W.shake = .25; m.p.visage('panique'); m.p.play('fall'); lance(c, 'sautPris', { nom: nom(id) }); W.to(m.p, { y: .9, z: 1.7 }, 330, 'out').then(() => { sfx.fall(); return W.to(m.p, { y: -14, rx: 4 }, 1300, 'in') }).then(() => { m.p.visible = false; if (m.p.parent) ecrase(m.p.position.x, 1.7, -4); et(id)?.remove() }) }
  const stop = W.tick(dt => {
    t += dt; const av = k; k += dt / T() * Math.PI * 2; if (k >= Math.PI * 2) { k -= Math.PI * 2; dernier = t - k / (Math.PI * 2) * T(); tour++; if (TT && tour > 12) alea = rnd(.92, 1 + Math.min(.6, (tour - 12) * .05)); juge = dernier + TARD; sfx.stomp({ v: .5, r: 1.2 }) } else if (av < Math.PI * 1.35 && k >= Math.PI * 1.35) sfx.whoosh({ v: .55, r: 2 / Math.max(.9, T()) }); d.angle(k)
    for (const m of M.values()) if (!m.mort) { const q = (t - m.saut) / AIR; m.p.position.y = q < 1 ? Math.sin(q * Math.PI) * .85 : 0 }
    if (juge > 0 && t >= juge) { juge = -1; if (tour === ESSAI) { c.question(TT ? 'Attention, ça compte ! Un seul survivra.' : `Attention, ça compte ! ${mots(max)} au maximum`); sfx.whistle() }
      const rate = V.filter(id => { const m = M.get(id); return !m.mort && !(m.saut >= dernier - AIR && m.saut <= dernier + TARD) })
      for (const id of tour <= ESSAI ? rate : shuffle(rate)) { const m = M.get(id); if (tour <= ESSAI) { m.p.visage('panique', .7); note(id, 'Raté !'); continue } if (morts.length >= max) break
        tombe(id) }
      for (const id of V) if (!M.get(id).mort) { if (tour > ESSAI) note(id, tour - ESSAI); else if (!rate.includes(id)) note(id, 'Bien !') } }
  })
  await c.ask({ type: 'rythme', q: 'Saute quand la corde arrive !', label: 'SAUTE !', emoji: '🦘' }, { dur: TT ? 170 : 75, who: J(V), early: false, timer: false, until: () => morts.length >= max || tour >= FIN, live: id => { const m = M.get(id); if (!m || m.mort || t - m.saut < AIR + repos2()) return; m.saut = t; sfx.hop({ v: .2 }) } })
  if (TT && morts.length < max) { c.question('La corde s’énerve !'); for (const id of V.filter(id => !M.get(id).mort).sort((a, b) => M.get(a).saut - M.get(b).saut).slice(0, max - morts.length)) { tombe(id); await c.wait(300) } }
  const L = V.filter(id => !morts.includes(id)); attends(c, 'Tu tiens debout !', '⚓', 'Regarde la télé', L); c.question(L.length === 1 ? `Il ne reste que ${nom(L[0])} sur le ponton !` : morts.length >= max ? 'Quota atteint : les autres sont sauvés !' : 'La corde est fatiguée. Vous êtes sauvés !'); sfx.whistle(); stop(); const k0 = k; W.anim(700, q => d.angle(k0 + (Math.PI - k0) * q)); L.forEach(id => { const p = M.get(id).p; W.to(p, { y: 0 }, 150); p.play('cheer', 2.4); et(id)?.classList.add('ok') }); await c.wait(2700); return [paris, morts]
}

// ---------- les dalles de verre ----------
async function dalles(c, max) {
  const T = tous(), morts = []; let L = vivants(), paris = null
  for (let r = 0; ; r++) { const R = await pont(c, L, r, T ? L.length - 1 : max); paris ||= R[0]; morts.push(...R[1]); L = L.filter(id => !morts.includes(id)); if (!T || L.length <= 1) return [paris, morts] }
}
async function pont(c, V, manche, max) { // manche 2 : le premier arrivé fait sauter le pont derrière lui
  const N = V.length, n = manche ? Math.max(1, N - 1) : 7, d = scene(c, 'verriere', { n }), P = new Map(), num = new Map(), morts = [], large = [[0, 8.6, 17.5], [0, .2, .6]]; W.view([0, 6.4, 16.5], [0, 1.2, 3]); theme('dalles'); voix(c, { x: -5.6, y: -5.2, z: -7, s: 1.5 })
  const file = (j, k = N) => { const q = Math.ceil(k / 2), r = j < q ? 0 : 1, m = r ? k - q : q; return { x: ((r ? j - q : j) - (m - 1) / 2) * 1.55, z: r ? 7.9 : 6 } }
  V.forEach((id, j) => { const p = perso(id, { ...file(j), s: .9 }); P.set(id, p); plaque(c, p, id, 1.8) })
  let paris = null; if (!manche) { lance(c, 'dalles'); paris = await carton(c, 'dalles', 'Les dalles de verre', '🪟', max) } else { attends(c, 'Le dernier pont', '💣', 'Le premier de l’autre côté fait sauter le pont !', V); await annonce(c, 'Le dernier pont', 'Le premier de l’autre côté fait TOUT sauter !'); await c.wait(1200) }
  // chacun prend un dossard : premier arrivé, premier servi
  c.question('Choisis ton dossard : il donne l’ordre de passage !'); const libres = () => Array.from({ length: N }, (_, i) => i + 1).filter(k => ![...num.values()].includes(k)), prend = (id, k) => { num.set(id, k); note(id, 'n° ' + k); dossard(P.get(id), k); P.get(id).play('cheer', 1); sfx.pop() }
  await c.ask({ type: 'dossard', n: N, libres: libres() }, { dur: 20, who: J(V), muet: true, joker: (id, rep, { rid, dur, v }) => { if (libres().includes(v)) { prend(id, v); rep.set(id, { v, t: 0 }); et(id)?.classList.add('ok'); attends(c, `Dossard n° ${v}`, '🎽', 'Bien joué… ou pas.', [id]) } const reste = V.filter(x => !num.has(x)); if (reste.length) view({ type: 'dossard', n: N, libres: libres(), rid, dur }, reste) } })
  for (const id of V) if (!num.has(id)) prend(id, pick(libres()))
  LAB.querySelectorAll('.ok').forEach(e => e.classList.remove('ok')); attends(c, 'L’ordre de passage…', '🎽', 'Regarde la télé', V); c.question('Et l’ordre de passage est…'); sfx.roll(.8); await c.wait(1900)
  const envers = !manche || Math.random() < .5, F = [...V].sort((a, b) => (num.get(b) - num.get(a)) * (envers ? 1 : -1)); signal(); W.shake = .25; c.question(envers ? `On commence par la FIN : le n° ${N} passe en premier !` : 'Cette fois, le n° 1 passe en premier !'); P.get(F[0]).visage('panique', 3); P.get(F.at(-1)).play('dance', 3); if (!manche) await parle(c, 'dallesRuse'); else await c.wait(1500)
  F.forEach((id, j) => { const p = P.get(id); p.play('run', .6); const q = Math.floor(j / 2); W.to(p, { x: (j % 2 ? 1 : -1) * (1.75 + (q % 2) * 1.5), z: 5.7 + Math.floor(q / 2) * 1.25 }, 600) }); await c.wait(900); P.forEach(p => { W.to(p, { ry: PI }, 300) })
  const bon = Array.from({ length: n }, () => Math.floor(rnd(0, 2))); let su = 0; W.view(...large, 700) // su : nombre de rangs déjà découverts
  const saute = async (p, r, k, ms = 300) => { sfx.hop(); await c.to(p, r < n ? { x: d.X[k], y: 0, z: d.Z(r), arc: .75 } : { x: rnd(-2.4, 2.4), y: 0, z: d.bout + rnd(-.3, .7), arc: .75 }, ms) }
  for (let j = 0; j < F.length && morts.length < max && su < n; j++) {
    const id = F[j], p = P.get(id), reste = F.slice(j + 1); attends(c, 'Retiens bien le chemin !', '🪟', `${nom(id)} est sur le verre`, reste); et(id)?.classList.add('moi'); W.view([0, 6.2, d.Z(su) + 9.4], [0, .3, d.Z(su) - .6], 700)
    for (let r = 0; r < su; r++) await saute(p, r, bon[r], 230)
    for (;;) {
      p.play('idle'); c.question(`${nom(id)}, n° ${num.get(id)} : gauche ou droite ?`); W.view([0, 6.2, d.Z(su) + 9.4], [0, .3, d.Z(su) - .6], 500); d.V[su].forEach(v => { v.material.emissiveIntensity = 1.1 })
      const a = await c.ask({ type: 'choice', q: `Rang ${su + 1} sur ${n} : quelle dalle ?`, two: true, options: [{ label: 'Gauche', emoji: '⬅️', value: 0, color: OPT[1] }, { label: 'Droite', emoji: '➡️', value: 1, color: OPT[0] }] }, { dur: 9, who: J([id]), muet: true }), k = a.get(id)?.v ?? Math.floor(rnd(0, 2)), r = su
      if (!a.has(id)) c.question('Trop lent : on te pousse !'); et(id)?.classList.remove('ok'); d.V[r].forEach(v => { v.material.emissiveIntensity = .35 }); W.view([d.X[k] * .4, 4.6, d.Z(r) + 6.2], [d.X[k] * .6, .5, d.Z(r)], 450); await saute(p, r, k, 480); await c.wait(750); su++
      if (k === bon[r]) { d.V[r][k].material.color.set('#7dffb0'); d.V[r][k].material.emissive.set('#1fae5c'); sfx.good({ v: .5 }); p.play('cheer', .8); note(id, `Rang ${su} sur ${n}`); await c.wait(650); if (su >= n) { await saute(p, n, 0); p.rotation.y = 0; p.play('dance'); et(id)?.classList.add('ok'); break } continue }
      morts.push(id); sfx.croc(); sfx.stun(); W.shake = .35; d.casse(r, k); d.V[r][1 - k].material.color.set('#7dffb0'); d.V[r][1 - k].material.emissive.set('#1fae5c'); p.rotation.y = 0; p.visage('panique'); p.play('fall'); et(id)?.classList.remove('moi'); et(id)?.classList.add('non'); note(id, 'Crac !'); lance(c, 'dallesPris', { nom: nom(id) }); attends(c, 'Crac !', '💥', 'Mauvaise dalle.', [id]); await c.wait(550)
      sfx.fall(); W.to(p, { y: -15, rx: 3, rz: rnd(-3, 3) }, 1200, 'in').then(() => { et(id)?.remove(); p.visible = false; if (p.parent) ecrase(p.position.x, p.position.z, -5) }); await c.wait(2700); break
    }
  }
  if (manche && morts.length < max) { // quelqu'un est passé : le pont explose avec tous ceux qui attendaient
    const gagne = F.find((id, j) => !morts.includes(id)), X2 = F.filter(id => id !== gagne && !morts.includes(id)); c.question(`${nom(gagne)} est passé : le pont saute !`); W.view(...large, 600); await c.wait(1300); sfx.boum({ v: 1, r: .7 }); W.shake = .7; d.V.forEach((v, r) => v.forEach((x, k) => x.visible && d.casse(r, k)))
    for (const id of X2) { const p = P.get(id), z = p.position.z, x = p.position.x; morts.push(id); et(id)?.classList.add('non'); p.visage('panique'); p.play('fall'); attends(c, 'Boum.', '💥', `${nom(gagne)} a fait sauter le pont.`, [id]); W.to(p, { x: x * .4, z: z - 4, y: 1, arc: 3, rx: 5 }, 800, 'out').then(() => { sfx.fall(); return W.to(p, { y: -15, rx: 9 }, 1100, 'in') }).then(() => { et(id)?.remove(); p.visible = false; if (p.parent) ecrase(p.position.x, p.position.z, -5) }); await c.wait(160) } await c.wait(2400)
  }
  const S1 = F.filter(id => !morts.includes(id)); c.question(S1.length === 1 ? `${nom(S1[0])} survit !` : manche ? 'Pont suivant !' : morts.length >= max ? 'Quota atteint : les autres sont sauvés !' : 'Le chemin est ouvert : tout le monde passe !'); sfx.whistle(); W.view(...large, 700); attends(c, 'Sauvé !', '🪟', 'Regarde la télé', S1); S1.forEach(id => { const p = P.get(id); p.rotation.y = 0; p.play('cheer', 2.4); et(id)?.classList.remove('moi'); et(id)?.classList.add('ok') }); await c.wait(2600); if (tous() && S1.length > 1) { c.question(`${S1.length} survivants : il reste un pont !`); await c.wait(1800) } return [paris, morts]
}

// ---------- le tir à la corde ----------
async function corde(c) {
  const morts = []; let L = vivants(), paris = null
  for (let r = 0; ; r++) { const R = await tirage(c, L, r); paris ||= R[0]; morts.push(...R[1]); L = L.filter(id => !morts.includes(id)); if (!tous() || L.length <= 1) return [paris, morts] }
}
async function tirage(c, dispo, manche) {
  const V = shuffle(dispo).sort((a, b) => exempts.has(b) - exempts.has(a)), arb = V.length % 2 ? V.pop() : null, m = V.length / 2, E = [V.slice(0, m), V.slice(m)]; if (arb) exempts.add(arb); const d = scene(c, 'vide'), DEP = 4.2, LIM = DEP - d.bord - .25; W.view([0, 7, 27], [0, -1.6, 0]); theme('corde'); voix(c, { x: -5.4, y: -1.1, z: -4.4, s: .9 }); const P = new Map(), pas = m > 1 ? Math.min(1.15, 3.7 / (m - 1)) : 1
  const g = W.group({ y: .86, z: .5 }); W.mesh(new W.Boite(19, .09, .09), '#d8b77c', { parent: g }); W.mesh(new W.Boite(.16, .6, .05), '#ff3b1f', { y: -.28, parent: g })
  E.forEach((L, k) => L.forEach((id, i) => { const s = k ? 1 : -1, p = perso(id, { x: s * (DEP + i * pas), z: .5 + (i % 2 ? -.2 : .2), s: .95, ry: -s * PI / 2 }); p.x0 = p.position.x; P.set(id, p); plaque(c, p, id, 1.95 + (i % 2) * .62) }))
  if (arb) { const p = perso(arb, { x: 0, y: .42, z: -4.2, s: .9 }); P.set(arb, p); plaque(c, p, arb, 1.9); note(arb, 'Arbitre') }
  let paris = null; if (!manche) { lance(c, 'corde'); paris = await carton(c, 'corde', 'Le tir à la corde', '🪢', m) } else { attends(c, 'Nouvelles équipes !', '🪢', 'Regarde la télé', dispo); await annonce(c, m > 1 ? `${m} contre ${m}` : 'Un contre un', 'Vos alliés sont devenus vos ennemis !') } if (arb) { c.question(`${nom(arb)} arbitre et passe !`); await c.wait(1500) } W.view([0, 4.5, m > 4 ? 20.5 : 18], [0, .8, 0], 900)
  if (arb) attends(c, 'Tu arbitres !', '🧑‍⚖️', 'Tu es déjà qualifié. Encourage-les… ou pas.', [arb]); c.question('TIREZ ! Chaque tape compte !'); E.flat().forEach(id => P.get(id).play('tire'))
  const tot = [0, 0], par = new Map(), score = c.add('<div class="equipes"><b>0</b><i>tapes</i><b>0</b></div>'), DUR = manche ? 28 : 40; let t = 0, x = 0, pas1 = 0
  const stop = W.tick(dt => { t += dt; const lim = m * Math.max(4, 16 - t * .3), but = clamp((tot[1] - tot[0]) / lim, -1.05, 1.05) * LIM; x += (but - x) * Math.min(1, dt * 2.6); const tr = x + Math.sin(t * 9) * .035; g.position.x = tr; pas1 -= dt; if (pas1 < 0) { pas1 = .55; sfx.stomp({ v: .28 }) }
    E.flat().forEach(id => { const p = P.get(id); p.position.x = p.x0 + tr; p.speed = .8 + Math.min(1.4, (p.elan = (p.elan || 0) * Math.exp(-dt * 3)) * .25) }); E.forEach((L, k) => { const peur = (k ? -x : x) > LIM * .55; if (peur !== !!L.peur) { L.peur = peur; L.forEach(id => P.get(id).visage(peur ? 'panique' : null)) } }) })
  await c.ask({ type: 'tap', q: 'Tape, tape, TAPE !', label: 'TIRE !', emoji: '🪢' }, { dur: DUR, who: J(V), early: false, until: () => Math.abs(x) >= LIM, live: (id, v) => { const k = E[0].includes(id) ? 0 : E[1].includes(id) ? 1 : -1, n = clamp(Math.round(+v) || 0, 0, 4); if (k < 0) return; tot[k] += n; par.set(id, (par.get(id) || 0) + n); P.get(id).elan = (P.get(id).elan || 0) + n; note(id, par.get(id)); score.children[k * 2].textContent = tot[k] } }); stop()
  if (Math.abs(x) < LIM) x = (tot[1] - tot[0] || Math.random() - .5) // temps écoulé : le plus grand total gagne
  const pk = x > 0 ? 0 : 1, morts = [...E[pk]].sort((a, b) => (par.get(a) || 0) - (par.get(b) || 0)), sens = pk ? 1 : -1, G1 = E[1 - pk], arr = -sens * LIM; c.question(`L’équipe de ${nom(G1[0])} gagne !`); sfx.whistle(); attends(c, 'La corde a parlé', '🪢', 'Regarde la télé', V)
  const x0 = g.position.x; await c.anim(500, k => { g.position.x = x0 + (arr - x0) * k; E.flat().forEach(id => { const p = P.get(id); p.position.x = p.x0 + g.position.x }) }, 'in'); W.view([-sens * 1.5, 5.6, 14.5], [sens * 1, -2.4, 0], 900); W.to(g, { y: -16, x: 0 }, 1800, 'in', 300)
  for (const id of morts) { const p = P.get(id), f = et(id); f?.classList.add('non'); p.visage('panique'); p.play('fall'); W.to(p, { x: sens * rnd(.2, 1.1), y: .5, z: rnd(.2, 1.4), arc: .8 }, 420, 'out').then(() => { f?.remove(); sfx.fall(); W.to(p, { y: -20, rx: rnd(4, 8) * sens, rz: rnd(-4, 4) }, 1500, 'in').then(() => { p.visible = false; if (p.parent) ecrase(p.position.x, 1, -9) }) }); await c.wait(300) }
  await c.wait(2500); score.remove(); W.view([-sens * 4.6, 2.8, 10.5], [-sens * 5.2, 1.1, .4], 800); sfx.fanfare({ v: .5 }); G1.forEach((id, i) => { const p = P.get(id); p.speed = 1; p.visage('joie'); W.to(p, { ry: 0 }, 300); p.play(i % 2 ? 'dance' : 'cheer') }); await parle(c, 'cordeFin'); await c.wait(1300); return [paris, morts]
}

// ---------- les billes ----------
async function billes(c) {
  const morts = [], T = tous() && !decisif; let L = vivants(), paris = null
  for (let r = 0; ; r++) { const R = await duels(c, L, r); paris ||= R[0]; morts.push(...R[1]); L = L.filter(id => !morts.includes(id)); if (!T || L.length <= 1) return [paris, morts] }
}
const PI2 = ['PAIR', 'IMPAIR'], ronds = n => '<i></i>'.repeat(n); let sait = false // sait : la manche d'essai des billes a déjà été jouée
async function duels(c, dispo, manche) { // en mode « tous » : moins de billes et mort subite plus tôt, les gagnants s'affrontent jusqu'au dernier
  const court = tous() && !decisif, DEPART = court ? 6 : 10, SUBITE = court ? manche ? 1 : 2 : 5; let V = shuffle(dispo), ex = null; if (V.length % 2) { ex = V.find(id => !exempts.has(id)) || V[0]; exempts.add(ex); V = V.filter(id => id !== ex) } const D = []; for (let i = 0; i < V.length; i += 2) D.push({ a: V[i], b: V[i + 1], n: new Map([[V[i], DEPART], [V[i + 1], DEPART]]), fin: null })
  const d = scene(c, 'cale', { n: D.length }), P = new Map(), cl = ['#ff8a3a', '#5fb4f5']; W.view([0, 4.2, D.length > 4 ? 15.5 : D.length > 2 ? 13 : 10.5], [0, 1.9, 0]); theme('billes'); voix(c, { x: D.length > 2 ? -6.6 : -4.6, z: -1.6, s: .95 })
  const tas = (D1, i) => { D1.g?.removeFromParent(); const g = D1.g = W.group({ x: d.T[i].x, y: 1, z: .8 }); [D1.a, D1.b].forEach((id, k) => { for (let q = 0; q < Math.min(14, D1.n.get(id)); q++) W.mesh(new W.Boule(.065, 12, 8), cl[k], { x: (k ? 1 : -1) * (.16 + (q % 3) * .14), y: .06, z: -.36 + Math.floor(q / 3) * .16, parent: g, m: { roughness: .1 } }) }) }
  D.forEach((D1, i) => { [D1.a, D1.b].forEach((id, k) => { const p = perso(id, { x: d.T[i].x + (k ? 1 : -1) * 1.12, z: .6, s: 1, ry: (k ? -1 : 1) * .75 }); P.set(id, p); plaque(c, p, id, k ? 2.05 : 2.75); note(id, DEPART) }); tas(D1, i) })
  let paris = null; if (!manche) { lance(c, decisif ? 'duelFinal' : 'billes'); paris = await carton(c, decisif ? 'duel' : 'billes', decisif ? 'Le duel final' : 'Les billes', '🔮', decisif ? 'Les billes' : D.length) } else { attends(c, 'Duel suivant !', '🔮', 'Les gagnants s’affrontent.', dispo); await annonce(c, D.length > 1 ? 'Duels suivants' : 'Dernier duel', 'Les gagnants s’affrontent !') } if (ex) { c.question(`${nom(ex)} n’a pas d’adversaire et passe !`); await c.wait(1500) }
  // tout le duel se suit au téléphone : l'adversaire, les billes de chacun, la manche, et le résultat
  const duel = (id, r, gain) => { const x = D.find(x => x.a === id || x.b === id), o = x.a === id ? x.b : x.a; return { moi: x.n.get(id), lui: x.n.get(o), nom: nom(o), avatar: byId.get(o).avatar, manche: r < 0 ? 0 : r >= SUBITE ? 7 : r + 1, gain } }
  // le rappel pair / impair reste affiché tout le long, et la première manche ne compte pas
  const memo = c.add(`<div class="memo"><div><b>PAIR</b><span>${ronds(2)}</span><span>${ronds(4)}</span></div><div><b>IMPAIR</b><span>${ronds(1)}</span><span>${ronds(3)}</span><span>${ronds(5)}</span></div></div>`), essai = !sait; sait = true
  const badge = essai && c.add('<div class="essai coin"><b class="outline">ESSAI</b></div>')
  for (let r = essai ? -1 : 0; D.some(x => !x.fin); r++) {
    const test = r < 0; if (essai && r === 0) { badge.remove(); for (const x of D) for (const id of [x.a, x.b]) note(id, x.n.get(id)); await annonce(c, 'Ça compte !', 'Même jeu, mais en vrai.') }
    const A = D.filter(x => !x.fin), cache = x => r % 2 ? x.b : x.a, devine = x => r % 2 ? x.a : x.b, ids = A.flatMap(x => [x.a, x.b]); c.question(test ? 'L’un CACHE des billes, l’autre DEVINE' : r < SUBITE ? `Manche ${r + 1} : cache, ou devine !` : 'Mort subite : le perdant donne TOUT !')
    for (const x of D) if (x.fin) { attends(c, 'Duel gagné !', '🏆', 'Les autres duels continuent.', [x.a === x.fin ? x.b : x.a]); attends(c, 'Tu es mort.', '💀', 'Les autres duels continuent.', [x.fin]) } attends(c, 'Tu passes !', '😎', 'Pas d’adversaire pour toi : regarde les duels.', autres([...P.keys()]))
    for (const x of A) { for (const [id, mot] of [[cache(x), 'cache'], [devine(x), 'devine']]) { note(id, `${x.n.get(id)} · ${mot}`); et(id)?.classList.toggle('cacheur', mot === 'cache'); et(id)?.classList.toggle('devineur', mot === 'devine') } P.get(cache(x)).play('think', 6) }
    const ans = await c.ask({ type: 'choice' }, { dur: test ? 25 : r < 2 ? 18 : 14, who: J(ids), per: p => { const x = A.find(x => x.a === p.id || x.b === p.id), o = x.a === p.id ? x.b : x.a, m = Math.min(5, x.n.get(p.id)), tout = r >= SUBITE
      return cache(x) === p.id ? { duel: duel(p.id, r), q: 'Tu CACHES combien de billes ?', aide: `Si ${nom(o)} se trompe, tu ${tout ? 'gagnes TOUT' : 'en gagnes autant'}. Si ${nom(o)} trouve, tu ${tout ? 'perds TOUT' : 'les perds'}.`, two: false, options: Array.from({ length: m }, (_, i) => ({ label: String(i + 1), billes: [i + 1], sous: PI2[(i + 1) % 2].toLowerCase(), value: i + 1, color: OPT[i] })) }
        : { duel: duel(p.id, r), q: `Tu DEVINES ce que cache ${nom(o)}`, aide: tout ? 'Juste : tu gagnes TOUT. Faux : tu perds TOUT.' : 'Juste : tu prends les billes cachées. Faux : tu en donnes autant.', options: [{ label: 'PAIR', billes: [2, 4], value: 0, color: OPT[1] }, { label: 'IMPAIR', billes: [1, 3, 5], value: 1, color: OPT[5] }] } } })
    // 1. la réponse de chacun, puis la main s'ouvre et on compte
    const R = A.map(x => { const h1 = cache(x), g1 = devine(x), k = ans.get(h1)?.v ?? 1 + Math.floor(Math.random() * Math.min(5, x.n.get(h1))), v = ans.get(g1)?.v ?? Math.floor(Math.random() * 2), ok = k % 2 === v, gg = ok ? g1 : h1, pp = ok ? h1 : g1, q = r >= SUBITE ? x.n.get(pp) : Math.min(k, x.n.get(pp)); return { x, h1, g1, k, v, ok, gg, pp, q, i: D.indexOf(x) } }), mains = []
    ids.forEach(id => et(id)?.classList.remove('ok')); for (const { g1, v } of R) note(g1, `dit ${PI2[v]}`); c.question('Les mains s’ouvrent…'); sfx.roll(.9); await c.wait(1500)
    for (const { x, k, i, h1 } of R) { x.g.visible = false; note(h1, `cachait ${k}`); mains.push(c.label(W.group({ x: d.T[i].x, y: 1, z: 1.3 }), `<div class="mainB"><span></span><b></b></div>`, .1)) }
    for (let n = 1; n <= 5; n++) { let la = 0; R.forEach(({ k }, j) => { if (n <= k) { la = 1; const e = mains[j].el || mains[j]; e.querySelector('span').innerHTML = ronds(n); e.querySelector('b').textContent = n } }); if (!la) break; sfx.pop({ r: 1 + n * .08 }); await c.wait(380) }
    R.forEach(({ k }, j) => { (mains[j].el || mains[j]).querySelector('b').textContent = `${k} = ${PI2[k % 2]}` }); await c.wait(1500)
    // 2. juste ou faux, et les billes changent de main
    c.question(test ? 'Juste : on les prend. Faux : on en donne autant !' : 'Juste : on prend. Faux : on donne !')
    for (const { x, h1, g1, k, v, ok, gg, pp, q, i } of R) { const e = mains[R.findIndex(z => z.x === x)]; (e.el || e).classList.add(ok ? 'juste' : 'faux'); (e.el || e).querySelector('b').textContent = ok ? 'JUSTE !' : 'FAUX !'
      if (!test) { x.n.set(gg, x.n.get(gg) + q); x.n.set(pp, x.n.get(pp) - q); tas(x, i) } x.g.visible = true; for (const id of [gg, pp]) et(id)?.classList.remove('cacheur', 'devineur'); et(gg)?.classList.add('ok'); et(pp)?.classList.add('non'); note(gg, test ? `gagnerait ${q}` : `${x.n.get(gg)} (+${q})`); note(pp, test ? `perdrait ${q}` : `${x.n.get(pp)} (−${q})`); P.get(gg).play('cheer', 1.8); P.get(pp).play('sad', 1.8)
      if (!x.n.get(pp)) x.fin = pp; const dit = id => id === g1 ? `${nom(h1)} cachait ${k} : c’est ${PI2[k % 2]}. Tu as dit ${PI2[v]}.` : `Tu cachais ${k} : c’est ${PI2[k % 2]}. ${nom(g1)} a dit ${PI2[v]}.`
      view({ type: 'result', ok: true, pts: null, duel: duel(gg, r, q), text: x.fin ? 'Duel gagné !' : test ? 'Bien joué ! (essai)' : `Tu prends ${s1(q, 'bille')} !`, blague: dit(gg) }, [gg]); view({ type: 'result', ok: false, pts: null, duel: duel(pp, r, -q), text: x.fin ? 'Plus de billes !' : test ? 'Raté ! (essai)' : `Tu donnes ${s1(q, 'bille')}`, blague: dit(pp) }, [pp]) }
    sfx.coin(); await c.wait(test ? 5200 : 3400); mains.forEach(e => W.unlabel(e)); for (const id of ids) et(id)?.classList.remove('ok', 'non'); for (const x of A) if (x.fin) { et(x.fin)?.classList.add('non'); et(x.a === x.fin ? x.b : x.a)?.classList.add('ok'); const p = P.get(x.fin); await W.to(p, { z: 2.4 }, 250); await abat(d.gardes[p.position.x > 0 ? 1 : 0], p, { recul: .5 }); await c.wait(250) } if (A.some(x => x.fin)) await c.wait(900)
  }
  memo.remove(); D.forEach(x => et(x.fin)?.remove()); await nettoie(c, d.gardes, D.map(x => P.get(x.fin))); await parle(c, 'billesFin'); return [paris, D.map(x => x.fin)]
}

// ---------- la marelle : à 3 ou 4, les deux premiers au Ciel vont en finale ----------
async function marelle(c) {
  const V = shuffle(vivants()).slice(0, 4), N = V.length, d = scene(c, 'toit', { n: N }), F = 9, CASES = [1, 2, 3, 4], fini = []; W.view([0, 6.9, 13], [0, 1.2, -.6]); theme('marelle'); voix(c, { x: -6.6, z: 1.6, s: .95 })
  const M = V.map((id, i) => { const p = perso(id, { x: d.X[i], z: d.Z(0), s: .95, ry: PI * .97 }); plaque(c, p, id, 2.05); note(id, `0 sur ${F}`); return { id, p, i, n: 0 } }), course = id => M.map(m => ({ nom: nom(m.id), n: m.n, moi: m.id === id, F }))
  lance(c, 'marelle'); const paris = await carton(c, 'marelle', 'La marelle', '🪨', 'Les 2 premiers vont en finale')
  for (let r = 0; fini.length < 2; r++) {
    const A = M.filter(m => !fini.includes(m)); c.question(`Tour ${r + 1} : combien de cases ?`); for (const m of fini) attends(c, 'En finale !', '🏆', 'Regarde les autres s’embrouiller.', [m.id]); attends(c, 'La marelle', '🪨', 'Regarde la télé', autres(V))
    const ans = await c.ask({ type: 'choice' }, { dur: 12, who: J(A.map(m => m.id)), per: p => ({ course: course(p.id), q: 'Évite le choix des autres !', options: CASES.map(n => ({ label: s1(n, 'case'), value: n, color: OPT[n] })) }) })
    LAB.querySelectorAll('.ok').forEach(e => e.classList.remove('ok')); for (const m of A) m.k = ans.get(m.id)?.v ?? 1 + Math.floor(rnd(0, 4)); for (const m of A) { m.avec = A.filter(q => q !== m && q.k === m.k); note(m.id, `${s1(m.k, 'case')}`) } sfx.roll(.7); await c.wait(1300)
    const bloques = A.filter(m => m.avec.length), libres = A.filter(m => !m.avec.length); for (const m of bloques) et(m.id)?.classList.add('non'); for (const m of libres) et(m.id)?.classList.add('ok')
    c.question(!libres.length ? 'Personne ne bouge !' : `${liste(libres.map(m => m.id))} ${libres.length > 1 ? 'avancent' : 'avance'} !`); if (bloques.length) { sfx.stun({ v: .6 }); W.shake = .15; bloques.forEach(m => m.p.visage('panique', 1.6)) }
    await Promise.all(libres.map(async m => { const but = m.n + m.k; for (; m.n < Math.min(F, but);) { m.n++; sfx.hop(); await c.to(m.p, { z: d.Z(m.n), arc: .7 }, 300) } m.trop = but - F }))
    for (const m of libres.filter(m => m.n >= F).sort((a, b) => b.trop - a.trop)) if (fini.length < 2) { fini.push(m); m.p.rotation.y = 0; m.p.play('cheer', 3); sfx.good() } else { m.n = F - 1; c.to(m.p, { z: d.Z(m.n), arc: .5 }, 350) } // la 3e personne arrivée au même tour est refoulée
    if (r >= 13 && fini.length < 2) { c.question('On s’arrête là : les plus avancés passent !'); for (const m of M.filter(m => !fini.includes(m)).sort((a, b) => b.n - a.n || Math.random() - .5)) if (fini.length < 2) fini.push(m) }
    for (const m of M) note(m.id, fini.includes(m) ? 'En finale !' : `${m.n} sur ${F}`)
    for (const m of A) { const f = fini.includes(m); view({ type: 'result', ok: f || !m.avec.length, pts: null, course: course(m.id), text: f ? 'Au Ciel ! Tu es en finale.' : m.avec.length ? 'Tu restes sur place !' : `Tu avances de ${s1(m.k, 'case')} !`, blague: m.avec.length ? `Même choix que ${liste(m.avec.map(q => q.id))}.` : '' }, [m.id]) }
    await c.wait(2300); if (fini.length < 2) for (const m of A) if (!fini.includes(m)) et(m.id)?.classList.remove('ok', 'non')
  }
  const morts = M.filter(m => !fini.includes(m)).sort((a, b) => a.n - b.n); c.question(`En finale : ${liste(fini.map(m => m.id))} !`); sfx.fanfare(); for (const m of fini) { et(m.id)?.classList.add('ok'); m.p.rotation.y = 0; m.p.play('dance') } for (const m of morts) { et(m.id)?.classList.add('non'); m.p.rotation.y = 0; m.p.play('sad') } await c.wait(1700)
  for (const m of morts) { et(m.id)?.remove(); await abat(d.gardes[d.X[m.i] > 0 ? 0 : 1], m.p, { recul: .6 }); await c.wait(250) } await c.wait(800); await nettoie(c, d.gardes, morts.map(m => m.p)); return [paris, morts.map(m => m.id)]
}

// ---------- pierre, feuille, ciseaux contre la poupée ----------
const SIGNES = [['Pierre', '✊'], ['Feuille', '✋'], ['Ciseaux', '✌️']]
async function pfc(c, max) {
  const d = scene(c, 'arene'), V = vivants(), morts = [], corps = []; if (tous()) max = V.length - 1; W.view([0, 4.9, 13.6], [0, 2.7, 0]); music('action'); voix(c, { x: -6.6, z: -.6 }); const P = rangee(c, V, { z: 2.6 }); let L = [...V]
  lance(c, 'pfc'); const paris = await carton(c, 'pfc', 'Pierre, feuille, ciseaux', '✊', max), main = c.add('<div class="signe"></div>')
  for (let r = 0; morts.length < max && (tous() || r < 12); r++) {
    main.textContent = ''; d.v.regarde(false); c.question(`Manche ${r + 1} : bats la poupée !`); const ans = await c.ask({ type: 'choice', q: 'Ton signe ?', options: SIGNES.map(([label, emoji], i) => ({ label, emoji, value: i, color: OPT[i] })) }, { dur: 10, who: J(L), muet: true }); LAB.querySelectorAll('.ok').forEach(e => e.classList.remove('ok'))
    for (const t of ['Pierre…', 'Feuille…', 'Ciseaux…']) { c.question(t); sfx.stomp({ v: .5 }); await c.wait(480) } const k = Math.floor(rnd(0, 3)), sig = new Map(L.map(id => [id, ans.get(id)?.v ?? Math.floor(rnd(0, 3))])); d.v.regarde(true); sfx.bip(); main.textContent = SIGNES[k][1]; anim(main, [{ transform: 'scale(.2)' }, { transform: 'scale(1.2)' }, { transform: 'none' }], 320); W.shake = .15
    c.question(`La poupée joue : ${SIGNES[k][0].toLowerCase()} !`); for (const id of L) note(id, SIGNES[sig.get(id)][1]); await c.wait(1300)
    const perd = L.filter(id => (sig.get(id) + 1) % 3 === k), tous1 = perd.length === L.length; let sort = tous1 ? [] : perd.sort((a, b) => (ans.get(b)?.t ?? 99) - (ans.get(a)?.t ?? 99)).slice(0, max - morts.length)
    for (const id of L) { const x = (sig.get(id) - k + 3) % 3; et(id)?.classList.add(sort.includes(id) ? 'non' : 'ok'); P.get(id).visage(sort.includes(id) ? 'panique' : 'joie', 2) ; if (!sort.includes(id)) attends(c, x === 1 ? 'Gagné !' : x ? 'Sauvé de justesse' : 'Égalité : sauvé', SIGNES[sig.get(id)][1], 'Prépare ton prochain signe.', [id]) }
    c.question(tous1 ? 'Elle vous bat tous… On recommence !' : sort.length ? `Battus : ${liste(sort)}` : 'Personne ne perd !'); await c.wait(1200)
    if (sort.length) { attends(c, 'Tu es mort.', '💀', `${SIGNES[k][0]} bat ${SIGNES[(k + 2) % 3][0].toLowerCase()}.`, sort); lance(c, 'pfcPris', { nom: nom(sort[0]) }); sort.forEach(id => et(id)?.remove()); await execute(c, d.gardes, sort.map(id => P.get(id))); morts.push(...sort); corps.push(...sort.map(id => P.get(id))); L = L.filter(id => !sort.includes(id)) }
    for (const id of L) { note(id, ''); et(id)?.classList.remove('ok', 'non') } await c.wait(500)
  }
  main.remove(); d.v.regarde(false); c.question(L.length === 1 ? `${nom(L[0])} a battu la poupée !` : 'La poupée en a assez. Sauvés !'); L.forEach(id => P.get(id).play('cheer', 2.5)); sfx.fanfare({ v: .6 }); await c.wait(1700); await nettoie(c, d.gardes, corps); return [paris, morts]
}

// ---------- les conteneurs : se mettre exactement au bon nombre ----------
async function conteneurs(c, max) {
  const morts = []; let L = vivants(), paris = null; if (tous()) max = L.length - 1
  for (let r = 0; morts.length < max; r++) {
    // le nombre demandé laisse toujours au moins une personne dehors
    const n = L.length, reste = max - morts.length, K = [1, 2, 3, 4].map(k => ({ k, q: Math.ceil(n / k) - 1 })).filter(o => o.q > 0 && o.q < 6 && n - o.q * o.k <= reste), bons = K.filter(o => o.k > 1), { k, q } = (bons.length && n > 2 ? pick(bons) : K[0]) || { k: 1, q: n - 1 }
    const d = scene(c, 'cour', { q }), P = rangee(c, L, { z: 3.3, s: .82 }), ou = new Map(), B = Array.from({ length: q }, () => ({ L: [], ferme: false })), corps = []; W.view([0, 5.4, 15], [0, 2, 0]); music('action'); voix(c, { x: -7.2, z: 2 })
    if (!r) { lance(c, 'conteneurs'); paris = await carton(c, 'conteneurs', 'Les conteneurs', '🚪', max) } attends(c, 'Prépare-toi !', '🚪', 'Un nombre va tomber…', L); c.question('Tenez-vous prêts…'); sfx.roll(.8); await c.wait(1600); const g = c.add(`<div class="nombre">${k}</div>`); signal(); W.shake = .2; anim(g, [{ transform: 'scale(3)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); c.question(k > 1 ? `Exactement ${k} par conteneur !` : 'Un seul par conteneur !')
    const place = (i, j) => { const w = Math.min(.68, d.B[i].w / (Math.min(k, 2) + .6)); return { x: d.B[i].x + (k > 1 ? (j % 2 - .5) * w : 0), z: -1.9 - Math.floor(j / 2) * .9 } }, DUR = 22; let t0 = 0
    const montre = () => { for (const id of L) view({ type: 'portes', q: k > 1 ? `Soyez exactement ${k} !` : 'Un seul par conteneur !', k, moi: ou.get(id) ?? -1, portes: B.map(b => ({ n: b.L.length, ferme: b.ferme })), rid: ridCourant(), dur: Math.max(1, DUR - t0) }, [id]); d.B.forEach((b, i) => b.mets(`${B[i].L.length}/${k}`, B[i].ferme)) }
    await c.ask({ type: 'portes', q: k > 1 ? `Soyez exactement ${k} !` : 'Un seul par conteneur !', k, moi: -1, portes: B.map(() => ({ n: 0, ferme: false })) }, { dur: DUR, who: J(L), early: false, until: () => B.every(b => b.ferme), live: (id, v, t) => {
      t0 = t; const i = +v, av = ou.get(id); if (!B[i] || !L.includes(id) || B[i].ferme || av === i || B[av]?.ferme) return; if (av != null) { B[av].L = B[av].L.filter(x => x !== id); B[av].L.forEach((x, j) => W.to(P.get(x), place(av, j), 250)) }
      B[i].L.push(id); ou.set(id, i); const p = P.get(id); p.play('run', .5); W.to(p, { ...place(i, B[i].L.length - 1), ry: 0 }, 480); sfx.hop(); if (B[i].L.length === k) { B[i].ferme = true; for (const x of B[i].L) et(x)?.classList.add('ok'); W.anim(520, () => {}).then(() => { d.B[i].ferme(); sfx.thud(); B[i].L.forEach(x => { if (et(x)) et(x).style.visibility = 'hidden' }) }) } montre() } })
    g.remove(); sfx.whistle(); if (!B.some(b => b.ferme)) { const b = [...B].sort((a, b) => b.L.length - a.L.length)[0]; b.ferme = true; if (!b.L.length) b.L.push(pick(L)) } // personne au complet : le conteneur le plus rempli est épargné
    const sauf = new Set(B.filter(b => b.ferme).flatMap(b => b.L)), dehors = L.filter(id => !sauf.has(id)).sort((a, b) => (ou.has(a) ? 1 : 0) - (ou.has(b) ? 1 : 0)), sort = dehors.slice(0, max - morts.length); attends(c, 'Sauvé !', '🚪', 'Regarde la télé', L.filter(id => !sort.includes(id))); attends(c, 'Tu es mort.', '💀', 'Pas de conteneur pour toi.', sort); await c.wait(700)
    c.question(sort.length > 1 ? `${sort.length} personnes sans abri !` : `${nom(sort[0])} reste dehors !`); lance(c, 'conteneursPris', { nom: nom(sort[0]) }); for (const id of sort) { const p = P.get(id); et(id)?.classList.add('non'); p.visage('panique'); W.to(p, { z: 2.6, x: clamp(p.position.x, -5, 5) }, 400) } await c.wait(1500); sort.forEach(id => et(id)?.remove()); corps.push(...sort.map(id => P.get(id))); await execute(c, d.gardes, corps); morts.push(...sort); L = L.filter(id => !sort.includes(id)); await c.wait(500)
    d.B.forEach((b, i) => { b.ouvre(); B[i].L.filter(id => L.includes(id)).forEach(id => { const p = P.get(id); if (et(id)) et(id).style.visibility = ''; W.to(p, { z: 1.4 }, 600); p.play('cheer', 2) }) }); sfx.slide(); c.question(L.length === 1 ? `${nom(L[0])} survit !` : `Encore ${L.length} debout !`); await c.wait(1300); await nettoie(c, d.gardes, corps)
  }
  return [paris, morts]
}

// ---------- cache-cache : la poupée ouvre toujours la caisse la plus pleine ----------
async function cachette(c, max) {
  const morts = []; let L = vivants(), paris = null, rien = 0; if (tous()) max = L.length - 1
  for (let r = 0; morts.length < max; r++) {
    const n = L.length, q = clamp(n, 3, 6), d = scene(c, 'reserve', { q }), P = rangee(c, L, { z: 4.6, s: .8 }); W.view([0, 5.6, 15.4], [0, 2, 0]); music('mystere'); voix(c, { x: -7.2, z: 3 })
    if (!r) { lance(c, 'cachette'); paris = await carton(c, 'cachette', 'Cache-cache', '🙈', max) } d.v.regarde(false); c.question('Choisis ta cachette… en secret !')
    const ans = await c.ask({ type: 'choice', q: 'Où tu te caches ?', two: true, options: Array.from({ length: q }, (_, i) => ({ label: `Caisse ${i + 1}`, value: i, color: OPT[i] })) }, { dur: 14, who: J(L), muet: true }), ou = new Map(L.map(id => [id, ans.get(id)?.v ?? Math.floor(rnd(0, q))])), dans = i => L.filter(id => ou.get(id) === i); attends(c, 'Chut…', '🤫', 'Ne respire plus.', L)
    c.question('Extinction des feux !'); LAB.innerHTML = ''; W.labels.clear(); await lumiere(.03, 400); sfx.whoosh(); for (const id of L) { const p = P.get(id), i = ou.get(id), G2 = dans(i), j = G2.indexOf(id); p.position.set(d.X[i] + (j - (G2.length - 1) / 2) * Math.min(.42, 1.2 / G2.length), .1, -.9 - (j % 2) * .3); p.scale.setScalar(.72); p.rotation.y = 0 } await c.wait(900); lumiere(1, 400); await c.wait(500)
    c.question('1… 2… 3… J’arrive !'); for (let i = 0; i < 3; i++) { sfx.stomp({ v: .5 }); await c.wait(450) } d.v.regarde(true); sfx.creak(); await c.wait(500)
    const plein = Math.max(...Array.from({ length: q }, (_, i) => dans(i).length)), premier = pick(Array.from({ length: q }, (_, i) => i).filter(i => dans(i).length === plein)), ouvre = [premier]; if (n > 4) ouvre.push(pick(Array.from({ length: q }, (_, i) => i).filter(i => i !== premier))); let pris = []
    for (const [x, i] of ouvre.entries()) { c.question(x ? 'Et une autre, au hasard…' : 'Elle ouvre la caisse la plus pleine…'); sfx.roll(.9); await d.regarde(i); await c.wait(900); d.B[i].ouvre(); sfx.thud(); W.shake = .25; const G2 = dans(i); G2.forEach(id => { P.get(id).visage('panique'); plaque(c, P.get(id), id, 1.7 + (G2.indexOf(id) % 2) * .5, 'non') }); pris.push(...G2); c.question(G2.length ? `Caisse ${i + 1} : ${liste(G2)} !` : `Caisse ${i + 1} : vide !`); await c.wait(1700) }
    if (pris.length === n) { pris = ++rien > 1 ? shuffle(pris).slice(1) : []; c.question(pris.length ? 'Tous au même endroit ? Un seul est épargné !' : 'Tous au même endroit ! Elle en rit encore : épargnés.'); await c.wait(2000) } else rien = 0
    const sort = pris.slice(0, max - morts.length); if (sort.length) { attends(c, 'Tu es mort.', '💀', 'Mauvaise cachette.', sort); lance(c, 'cachettePris', { nom: nom(sort[0]) }); for (const [j, id] of sort.entries()) { et(id)?.remove(); const p = P.get(id); W.to(p, { z: 2.6, y: 0, x: clamp(p.position.x + (j - (sort.length - 1) / 2) * .8, -5.4, 5.4), arc: .8 }, 450) } await c.wait(550); await execute(c, d.gardes, sort.map(id => P.get(id))); morts.push(...sort); L = L.filter(id => !sort.includes(id)) }
    await c.wait(300); d.B.forEach(b => b.ouvre()); sfx.slide(); for (const id of L) { const p = P.get(id); if (!et(id)) plaque(c, p, id, 1.7 + (L.indexOf(id) % 2) * .5, 'ok'); p.visage(); p.play('cheer', 1.8) } attends(c, 'Pas trouvé !', '😮‍💨', L.length > 1 && morts.length < max ? 'Il va falloir changer de cachette.' : 'Regarde la télé', L); c.question(L.length === 1 ? `Personne n’a trouvé ${nom(L[0])} !` : `Encore ${L.length} debout !`); await c.wait(1900); await nettoie(c, d.gardes, sort.map(id => P.get(id)))
  }
  return [paris, morts]
}

// ---------- les lampes : refaire la suite, de plus en plus longue ----------
async function lampes(c, max) {
  const d = scene(c, 'signaux'), V = vivants(), morts = [], corps = []; if (tous()) max = V.length - 1; W.view([0, 5, 14.2], [0, 2.9, 0]); music('quiz'); voix(c, { x: -7, z: .4 }); const P = rangee(c, V, { z: 3 }); let L = [...V]
  lance(c, 'lampes'); const paris = await carton(c, 'lampes', 'Les lampes', '💡', max)
  for (let r = 0; morts.length < max && (tous() || r < 8); r++) {
    const lg = 3 + r, S1 = []; for (let i = 0; i < lg; i++) { let k; do k = Math.floor(rnd(0, 4)); while (i > 1 && k === S1[i - 1] && k === S1[i - 2]); S1.push(k) } const ms = Math.max(380, 720 - r * 45)
    c.question(`Retiens les ${lg} lampes !`); attends(c, 'Regarde la télé !', '💡', `${lg} lampes à retenir`, L); music(null); await c.wait(1500); for (const k of S1) { d.allume(k, ms * .72); sfx.bip({ r: [.75, .95, 1.2, 1.5][k], v: .6 }); await c.wait(ms) } await c.wait(350); music('quiz'); c.question('À vous ! Refaites la même suite.')
    const ans = await c.ask({ type: 'sequence', q: 'Refais la suite !', len: lg, keys: d.C.map(color => ({ color })) }, { dur: 8 + lg * 1.7, who: J(L), muet: true }); LAB.querySelectorAll('.ok').forEach(e => e.classList.remove('ok')); c.question('Vérification…'); sfx.roll(.8); await c.wait(1100)
    const juste = id => { const a = ans.get(id)?.v; let i = 0; while (Array.isArray(a) && i < lg && a[i] === S1[i]) i++; return i }, tps = id => ans.get(id)?.t ?? 99, pire = (a, b) => juste(a) - juste(b) || tps(b) - tps(a)
    let sort = L.filter(id => juste(id) < lg).sort(pire), lent = false, nuls = false; if (sort.length === L.length) { sort = sort.slice(0, 1); nuls = true } else if (!sort.length && r > 2) { sort = [...L].sort(pire).slice(0, 1); lent = true } sort = sort.slice(0, max - morts.length) // tout le monde se trompe : seul le pire meurt ; tout le monde réussit : après trois suites, le plus lent meurt
    for (const id of L) { note(id, juste(id) < lg ? `${juste(id)} sur ${lg}` : '✔'); et(id)?.classList.add(sort.includes(id) ? 'non' : 'ok') } for (const k of S1) { d.allume(k, 170); await c.wait(190) } c.question(lent ? `Tout est juste ! Mais ${nom(sort[0])} est trop lent.` : nuls ? `Que des erreurs ! La pire : ${nom(sort[0])}` : sort.length ? `Perdu : ${liste(sort)}` : 'Tout le monde a bon !'); attends(c, 'Encore en vie !', '💡', 'La prochaine suite sera plus longue.', L.filter(id => !sort.includes(id))); await c.wait(1500)
    if (sort.length) { attends(c, 'Tu es mort.', '💀', 'Un trou de mémoire. Et un autre.', sort); lance(c, 'lampesPris', { nom: nom(sort[0]) }); sort.forEach(id => et(id)?.remove()); await execute(c, d.gardes, sort.map(id => P.get(id))); morts.push(...sort); corps.push(...sort.map(id => P.get(id))); L = L.filter(id => !sort.includes(id)) } for (const id of L) { note(id, ''); et(id)?.classList.remove('ok', 'non') } await c.wait(400)
  }
  c.question(L.length === 1 ? `${nom(L[0])} a une mémoire d’éléphant !` : 'Les lampes ont grillé. Sauvés !'); L.forEach(id => P.get(id).play('cheer', 2.5)); sfx.fanfare({ v: .6 }); await c.wait(1700); await nettoie(c, d.gardes, corps); return [paris, morts]
}

// ---------- la patate chaude : une bombe, une mèche dont personne ne connaît la longueur ----------
/** Il explose : souffle, fumée, morceaux, et le corps retombe derrière. */
async function explose(p) {
  const o = p.position, v = new W.V3(o.x, o.y + .8, o.z + .4); sfx.boum({ v: 1, r: .6 }); sfx.squish({ v: 1, r: .8 }); W.shake = .7; ecran(9); blesse(p); if (p.joueur && tous()) arrache(p, palier(p.joueur, 1), cote(p.joueur)); gerbe(v, { n: 90, haut: 7, large: 3.4, gros: .11, morceaux: 9 })
  for (let i = 0; i < 9; i++) { const m = W.mesh(new W.Boule(1, 16, 12), new W.Uni({ color: i < 3 ? '#ffb03a' : '#2a2a2e', transparent: true }), { x: v.x, y: v.y, z: v.z, s: .1, cast: false }), dx = rnd(-1.6, 1.6), dy = rnd(0, 1.8), G2 = i < 3 ? rnd(1, 1.7) : rnd(.6, 1.2); W.anim(i < 3 ? 320 : 1100, k => { m.scale.setScalar(.1 + G2 * k); m.position.set(v.x + dx * k, v.y + dy * k, v.z); m.material.opacity = (1 - k) * .85 }, 'out').then(() => m.removeFromParent()) }
  p.play('fall'); await W.to(p, { y: .3, z: o.z - 1.5, ry: 0, rz: o.x > 0 ? -PI / 2 : PI / 2, arc: 2.6 }, 720, 'out'); if (p.parent) { sfx.thud(); meurt(p) }
}
async function patate(c, max) {
  const d = scene(c, 'chaufferie'), V = vivants(), morts = [], corps = []; if (tous()) max = V.length - 1; W.view([0, 4.4, 13.2], [0, 2.1, 0]); music('mystere'); voix(c, { x: -6.6, z: -1.2, s: 1 }); const P = rangee(c, V, { z: 2.2, s: .95 }); let L = [...V]
  lance(c, 'patate'); const paris = await carton(c, 'patate', 'La patate chaude', '💣', max), main = id => { const o = P.get(id).position; return { x: o.x, y: .5, z: o.z + .8 } }
  for (let r = 0; morts.length < max; r++) {
    let p0 = pick(L), avant = null, t = 0, bip = 0; const M = L.length > 4 ? rnd(7, 13) : rnd(6, 14), b = W.add('bombe', { ...main(p0), y: 7, s: .55 }); music(r % 2 ? 'action2' : 'action'); c.question(r ? 'Une autre bombe !' : 'La bombe tombe…'); sfx.fall({ v: .4 }); attends(c, 'La bombe arrive…', '💣', 'Pourvu que ce ne soit pas toi.', L); await W.to(b, { y: .5 }, 700, 'in'); sfx.thud()
    const stop = W.tick(dt => { t += dt; bip -= dt; const k = Math.min(1, t / M); if (bip < 0) { bip = .7 - .3 * k; sfx.tick({ v: .8 }) } b.scale.setScalar(.55 * (1 + Math.abs(Math.sin(t * (5 + 4 * k))) * .12)) }) // la mèche siffle, mais ne dit pas quand
    while (t < M) {
      const id = p0, choix = L.filter(x => x !== id && (x !== avant || L.length < 3)); for (const x of L) { et(x)?.classList.toggle('non', x === id); P.get(x).visage(x === id ? 'panique' : null) } note(id, '💣'); c.question(`${nom(id)} a la bombe !`); attends(c, `${nom(id)} a la bombe !`, '😬', 'Tu peux la recevoir d’une seconde à l’autre.', L.filter(x => x !== id))
      const a = await c.ask({ type: 'choice', q: 'VITE ! À qui tu la donnes ?', two: true, options: choix.map((x, i) => ({ label: nom(x), avatar: byId.get(x)?.avatar, value: x, color: OPT[i % 8] })) }, { dur: 5, who: J([id]), muet: true, timer: false, until: el => t >= M || el > 5 || !byId.get(id)?.on && el > 1.2 }); if (t >= M) break
      const v = a.get(id)?.v, x = choix.includes(v) ? v : pick(choix); if (!a.has(id)) c.question(`Trop lent : elle glisse vers ${nom(x)} !`); note(id, ''); avant = id; p0 = x; sfx.whoosh({ v: .6 }); await W.to(b, { ...main(x), arc: 1.7 }, 380); sfx.pop() }
    stop(); b.removeFromParent(); morts.push(p0); corps.push(P.get(p0)); L = L.filter(x => x !== p0); music(null); et(p0)?.remove(); c.question(`BOUM ! ${nom(p0)}…`); attends(c, 'BOUM !', '💥', 'Elle était pour toi.', [p0]); attends(c, 'Ouf !', '😮‍💨', `${nom(p0)} a tout pris.`, L); await explose(P.get(p0)); lance(c, 'patatePris', { nom: nom(p0) }); for (const x of L) P.get(x).visage(); await c.wait(L.length > 1 ? 1500 : 900)
  }
  c.question(L.length === 1 ? `${nom(L[0])} a encore tous ses doigts !` : 'Plus de bombes. Sauvés !'); L.forEach(id => { et(id)?.classList.remove('non'); P.get(id).play('cheer', 2.5) }); sfx.fanfare({ v: .6 }); await c.wait(1700); await nettoie(c, d.gardes, corps); return [paris, morts]
}

// ---------- le ballon : le plus gros possible, sans qu'il éclate ----------
async function ballon(c, max) {
  const d = scene(c, 'chaufferie'), V = vivants(), morts = [], corps = [], DUR = 10, K = ['#f2545b', '#3fa7f5', '#ffc93c', '#3ccb7f', '#b07cf0', '#ff8a3a', '#ff7eb6', '#5fd6d0', '#e8e2d0', '#8fa0ff']; if (tous()) max = V.length - 1; W.view([0, 4.2, 13.8], [0, 2.3, 0]); theme('jacques'); voix(c, { x: -6.8, z: -1.4, s: 1 }); const P = rangee(c, V, { z: 2, s: .82 }); let L = [...V], paris = null; for (const l of W.labels) if (l.o.joueur) l.dy = -.42
  lance(c, 'ballon'); paris = await carton(c, 'ballon', 'Le ballon', '🎈', max)
  for (let r = 0; morts.length < max; r++) {
    const M = new Map(L.map(id => { const o = P.get(id).position, g = W.group({ x: o.x, y: 1.55, z: o.z + .1 }), m = W.mesh(new W.Boule(1, 32, 24), new W.Mat({ color: K[V.indexOf(id)], roughness: .22 }), { parent: g }); W.mesh(new W.Tube(.012, .012, .5, 6), '#e8e2d0', { y: -.2, parent: g, cast: false }); return [id, { g, m, k: 0, on: 0, lim: rnd(.42, 1), mort: 0 }] })), taille = m => Math.round(10 + m.k * 90)
    c.question(r ? 'Un nouveau ballon !' : 'Gonfle ! Le plus petit ballon meurt.'); let t = 0; const forme = m => { const s = .1 + m.k * .62; m.m.scale.set(s, s * 1.14, s); m.m.position.y = s * 1.14 }; M.forEach(forme)
    const eclate = (id, m) => { m.mort = 1; m.g.visible = false; sfx.boum({ v: .6, r: 2 }); W.shake = .15; note(id, 'Éclaté !'); et(id)?.classList.add('non'); P.get(id).visage('panique'); attends(c, 'Éclaté !', '💥', 'Tu as vu trop gros.', [id]); for (let i = 0; i < 9; i++) { const q = W.mesh(new W.Boite(.13, .02, .1), m.m.material, { x: m.g.position.x, y: 2.1, z: m.g.position.z, cast: false }); W.to(q, { x: q.position.x + rnd(-1.2, 1.2), y: .05, z: q.position.z + rnd(-.6, 1), rx: rnd(-5, 5), arc: 1 }, 700).then(() => q.removeFromParent()) } }
    const stop = W.tick(dt => { t += dt; for (const [id, m] of M) { if (m.mort) continue; if (m.on && t < DUR) { m.k = Math.min(1, m.k + dt / 7.5); note(id, taille(m) + ' cm'); forme(m); if (m.k >= m.lim) { eclate(id, m); continue } } const peur = m.k > m.lim - .13; m.g.rotation.z = peur ? Math.sin(t * 46) * .13 : Math.sin(t * 2 + m.g.position.x) * .04; m.g.position.x = P.get(id).position.x + (peur ? Math.sin(t * 60) * .035 : 0) } }) // il tremble juste avant d'éclater
    await c.ask({ type: 'hold', q: 'Gonfle ! S’il tremble, LÂCHE !', label: 'GONFLER', emoji: '🎈' }, { dur: DUR, who: J(L), early: false, live: (id, v) => { const m = M.get(id); if (m) m.on = v ? 1 : 0 }, until: () => t >= DUR || [...M.values()].every(m => m.mort) }); M.forEach(m => { m.on = 0 }); sfx.whistle(); const R = [...L].sort((a, b) => M.get(a).mort - M.get(b).mort || M.get(b).k - M.get(a).k), ent = R.filter(id => !M.get(id).mort) // du meilleur au pire
    let sort = L.filter(id => M.get(id).mort); if (sort.length === L.length) { sort = R.slice(1); c.question(`Tous éclatés ! ${nom(R[0])} avait le plus gros : épargné.`) } else { const n = ent.length > 5 ? 2 : ent.length > 1 ? 1 : 0, petits = ent.slice(ent.length - n); petits.forEach(id => { et(id)?.classList.add('non'); P.get(id).visage('panique') }); sort.push(...petits); await c.wait(500); c.question(petits.length ? `${petits.length > 1 ? 'Les plus petits' : 'Le plus petit'} : ${liste(petits)} !` : `Seul ${nom(ent[0])} a encore son ballon !`) }
    sort = sort.sort((a, b) => R.indexOf(b) - R.indexOf(a)).slice(0, max - morts.length); L = L.filter(id => !sort.includes(id)); L.forEach(id => et(id)?.classList.add('ok')); attends(c, 'Encore en vie !', '🎈', 'Regarde la télé', L); await c.wait(1700); stop(); attends(c, 'Tu es mort.', '💀', 'Dégonflé.', sort); lance(c, 'ballonPris', { nom: nom(sort[0]) }); sort.forEach(id => et(id)?.remove())
    M.forEach((m, id) => { if (!m.mort) W.to(m.g, { y: 12 }, 1800, 'in').then(() => m.g.removeFromParent()) }); await execute(c, d.gardes, sort.map(id => P.get(id))); morts.push(...sort); corps.push(...sort.map(id => P.get(id))); for (const id of L) { note(id, ''); et(id)?.classList.remove('ok', 'non'); P.get(id).visage() } await c.wait(500)
  }
  c.question(L.length === 1 ? `${nom(L[0])} a du souffle !` : 'Plus de ballons. Sauvés !'); L.forEach(id => P.get(id).play('cheer', 2.5)); sfx.fanfare({ v: .6 }); await c.wait(1700); await nettoie(c, d.gardes, corps); return [paris, morts]
}

// ---------- la courte paille : rien que de la chance ----------
async function paille(c, max) {
  const d = scene(c, 'arene'), V = vivants(), morts = [], corps = []; if (tous()) max = V.length - 1; W.view([0, 4.9, 13.8], [0, 2.3, 0]); music('mystere'); voix(c, { x: -6.6, z: -.6 }); const P = rangee(c, V, { z: 1.9, s: .85 }); let L = [...V]
  lance(c, 'paille'); const paris = await carton(c, 'paille', 'La courte paille', '🌾', max)
  for (let r = 0; morts.length < max; r++) {
    const n = L.length, nb = Math.min(max - morts.length, n > 6 ? 3 : n > 3 ? 2 : 1), courtes = new Set(shuffle(Array.from({ length: n }, (_, i) => i + 1)).slice(0, nb)), num = new Map(), pas = Math.min(1, 8.4 / n), caisse2 = W.group({ z: 4.1 }); W.mesh(new W.Boite(n * pas + .5, .85, .7), '#7a5534', { y: .42, parent: caisse2 }); W.mesh(new W.Boite(n * pas + .6, .12, .8), '#e8601c', { y: .85, parent: caisse2 })
    const T = Array.from({ length: n }, (_, i) => { const h2 = courtes.has(i + 1) ? .55 : 1.5, g = W.group({ x: (i - (n - 1) / 2) * pas, y: 1.22, z: 4.1 }); W.mesh(new W.Tube(.05, .05, h2, 12), '#e9c46a', { y: -h2 / 2, parent: g }); if (h2 < 1) W.mesh(new W.Tube(.062, .062, .16, 12), '#d3172b', { y: -h2 + .08, parent: g }); g.tag = c.label(g, `<div class="et petit paille">${i + 1}</div>`, .22); return g })
    d.v.regarde(false); c.question(nb > 1 ? `${nb} pailles courtes : ${nb} morts !` : 'Une paille courte : un mort !'); const libres = () => T.map((_, i) => i + 1).filter(k => ![...num.values()].includes(k)), prend = (id, k) => { num.set(id, k); note(id, 'n° ' + k); T[k - 1].tag?.classList.add('ok'); sfx.pop() } // les pailles ne bougent pas avant le tirage : on verrait les courtes
    await c.ask({ type: 'dossard', q: 'Prends une paille !', n, libres: libres() }, { dur: 14, who: J(L), muet: true, joker: (id, rep, { rid, dur, v }) => { if (libres().includes(v)) { prend(id, v); rep.set(id, { v, t: 0 }); et(id)?.classList.add('ok'); attends(c, `Paille n° ${v}`, '🤞', 'Longue ? Courte ? Regarde la télé.', [id]) } const reste = L.filter(x => !num.has(x)); if (reste.length) view({ type: 'dossard', q: 'Prends une paille !', n, libres: libres(), rid, dur }, reste) } }); for (const id of L) if (!num.has(id)) prend(id, pick(libres()))
    LAB.querySelectorAll('.et.ok').forEach(e => e.classList.remove('ok')); c.question('On tire…'); d.v.regarde(true); sfx.creak(); sfx.roll(.9); await c.wait(1200); let trouve = 0
    for (const id of shuffle(L)) { if (trouve === nb) break; const k = num.get(id), g = T[k - 1], o = P.get(id).position, mal = courtes.has(k); if (g.tag) W.unlabel(g.tag); P.get(id).visage('panique'); await W.to(g, { y: 3.1 }, L.length > 5 ? 420 : 650); sfx[mal ? 'stun' : 'good']({ v: .5 }); if (mal) { trouve++; W.shake = .2 } note(id, mal ? 'COURTE !' : 'Longue'); et(id)?.classList.add(mal ? 'non' : 'ok'); P.get(id).visage(mal ? 'panique' : 'joie'); W.to(g, { x: o.x + .1, y: mal ? 1.15 : 1.75, z: o.z + .75, arc: .4 }, 420); await c.wait(L.length > 5 ? 350 : 600) }
    const sort = L.filter(id => courtes.has(num.get(id))); L = L.filter(id => !sort.includes(id)); L.forEach(id => { et(id)?.classList.add('ok'); P.get(id).visage('joie', 2) }); c.question(`Trop court : ${liste(sort)} !`); attends(c, 'Paille longue !', '😮‍💨', 'Tu vis encore un peu.', L); attends(c, 'Tu es mort.', '💀', 'La plus courte était pour toi.', sort); await c.wait(1300); lance(c, 'paillePris', { nom: nom(sort[0]) }); T.forEach(g => { if (g.tag) W.unlabel(g.tag); W.to(g, { y: -2 }, 300).then(() => g.removeFromParent()) }); W.to(caisse2, { y: -2 }, 400).then(() => caisse2.removeFromParent())
    sort.forEach(id => et(id)?.remove()); await execute(c, d.gardes, sort.map(id => P.get(id))); morts.push(...sort); corps.push(...sort.map(id => P.get(id))); for (const id of L) { note(id, ''); et(id)?.classList.remove('ok', 'non') } await c.wait(500)
  }
  d.v.regarde(false); c.question(L.length === 1 ? `${nom(L[0])} a une chance de cocu !` : 'Plus de pailles. Sauvés !'); L.forEach(id => P.get(id).play('cheer', 2.5)); sfx.fanfare({ v: .6 }); await c.wait(1700); await nettoie(c, d.gardes, corps); return [paris, morts]
}

// ---------- déroulé ----------
const EPREUVES = { soleil, patate, conteneurs, biscuits, ballon, cachette, saut, paille, lampes, dalles, pfc, chaises, jacques, corde, billes }, NEUVES = ['patate', 'ballon', 'paille', 'conteneurs', 'cachette', 'lampes', 'pfc']
/** Tire n épreuves en évitant celles de la dernière partie. */
function tirage13(L, n) { let vu = []; try { vu = JSON.parse(localStorage.quaiVu || '[]') } catch {} const R = shuffle(L).sort((a, b) => vu.includes(a) - vu.includes(b)).slice(0, n); return R }
let court = localStorage.quaiCourt === '1' // mode « tous » : toutes les épreuves, ou six seulement

const REGLES2 = [['⚓', 'Des jeux d’enfants. Tu perds, tu meurs.'], ['🧟', 'On joue jusqu’au dernier debout. Puis tout le monde revient !'], ['⭐', 'Un point par joueur mort avant toi.'], ['🏆', 'Les quatre meilleurs jouent leur place en finale.']], REGLES = [['⚓', 'Des jeux d’enfants. Tu perds, tu es éliminé.'], ['🔢', 'Chaque épreuve a son nombre maximum d’éliminés.'], ['👻', 'Éliminé ? Parie sur le prochain à tomber.'], ['🏆', 'À la fin, il n’en reste qu’un debout.']]
/** L'entrée : les portes s'ouvrent, chacun apparaît avec son prénom et son numéro. */
async function entree(c) {
  const d = hangar(c), P = [...d.P], sol = P.map(([, p]) => p.position.clone()); for (const [id, p] of P) { p.visible = false; et(id).style.visibility = 'hidden' } d.c.mets(0); lumiere(.12, 0); W.view([0, 2, 7.5], [0, 2.2, -5]); await c.wait(600); signal(); await c.wait(500); sfx.creak({ v: 1, r: .6 }); d.ouvre(); W.shake = .15; await c.wait(1300)
  const carte = c.add('<div class="arrivant"><small></small><b></b></div>')
  for (const [i, [id, p]] of P.entries()) {
    if (passe) break; p.visible = true; p.position.set(0, 0, -5.3); p.rotation.y = 0; d.l.position.set(0, 8, 5); d.l.target.position.set(0, 1, -2.6); d.l.intensity = 330; W.view([0, 1.9, 4], [0, 1.45, -4]); p.play('run'); W.to(p, { z: -2.4 }, 520, 'out').then(() => p.play(pick(['wave', 'cheer', 'point', 'think']))); carte.children[0].textContent = 'N° ' + String(byId.get(id).avatar.n ?? i + 1).padStart(2, '0'); carte.children[1].textContent = nom(id); anim(carte, [{ transform: 'translateX(-900px)' }, { transform: 'none' }], 260); sfx.stomp({ v: .6 }); d.c.mets(i + 1); await c.wait(1450); p.play('run'); W.to(p, { x: sol[i].x, z: sol[i].z }, 500).then(() => { p.play('idle'); if (i < P.length - 1) p.visible = false }); await c.wait(180)
  }
  carte.remove(); P.forEach(([id, p], i) => { p.visible = true; p.rotation.y = 0; if (passe) { p.position.copy(sol[i]); p.play('idle') } et(id).style.visibility = '' }); d.c.mets(P.length); d.l.intensity = 0; W.view([0, 4.2, 14.6], [0, 3.5, 0], 900); lumiere(1, 700); d.ouvre(false); await c.wait(900); sfx.thud(); W.shake = .25
}
async function intro(c) {
  const rid = nouveauRid(), boss = online()[0]?.id; passe = false; music('mystere')
  for (const p of players) view({ type: 'wait', title: 'Les portes se ferment…', emoji: '🔦', sub: 'Regarde la télé', btn: p.id === boss ? 'Passer le blabla' : null, rid }, [p.id]); ecoute({ input: m => { if (m.rid === rid && m.pid === boss) { passe = true; suivant?.() } } })
  await entree(c); await parle(c, 'bonsoir'); await parle(c, 'regle'); ecoute({ input: null }); passe = false; scene(c, 'hangar'); W.view([-1.6, 3.2, 10.5], [-1.6, 2.7, 0]); voix(c, { x: -5.4, z: 1.8, s: 1.2 }); attends(c, 'Les règles', '📖', 'Regarde la télé'); const box = c.add('<div class="regles"><h1 class="outline">Les règles</h1></div>')
  for (const [e, t] of tous() ? REGLES2 : REGLES) { const r = h(`<div class="panel"><i>${e}</i><span>${esc(t)}</span></div>`); box.append(r); anim(r, [{ transform: 'translateX(1500px)' }, { transform: 'none' }], 380); sfx.whoosh(); c.hote.play(); await c.wait(3000) }
  const btn = h('<button class="btn" style="right:60px;top:940px">Compris !</button>'); UI.append(btn); await waitNext('Compris !', { c, btn, title: 'Les règles', emoji: '📖', sub: 'Une question ? C’est maintenant !', auto: auto ? 2500 : 60000 })
}
/** Deux gardes apportent un ticket à gratter géant ; le gagnant l'attrape et le brandit. (Le vrai Cash est remis à la main.) */
async function remise(c, d, p, g, verdict) {
  const Y = 1.4, Z = 3.6, t = ticket({ x: 15, y: Y, z: Z, s: .8 }), bord = t.large * .4 + .3, [a, b] = [-1, 1].map(s => { const v = veilleur(W, { x: 15 + s * bord, z: Z - .42, ry: -PI / 2 }); v.porte(true); return v })
  p.play('think', 4); p.visage('panique', 1.2); verdict('Un instant…'); signal(); W.view([0, 3.4, 14], [0, 2.5, 0], 700); for (let i = 0; i < 9; i++) W.anim(i * 270 + 1, () => {}).then(() => sfx.stomp({ v: .35, r: 1.2 }))
  let k = 0; const stop = W.tick(q => { k += q; t.position.y = Y + Math.abs(Math.sin(k * 7)) * .07; t.rotation.z = Math.sin(k * 7) * .02 })
  await Promise.all([[t, 0], [a, -bord], [b, bord]].map(([o, x]) => W.to(o, { x }, 2500, 'out'))); stop(); t.rotation.z = 0; t.position.y = Y; W.to(a, { ry: PI / 2 }, 250); W.to(b, { ry: -PI / 2 }, 250)
  // gros plan sur le ticket
  p.visage('joie'); p.play('cheer', 3); sfx.fanfare(); W.view([0, 4.4, 10.8], [0, 2.45, 2.4], 650); verdict(`${nom(g)} a le droit de sortir !`); view({ type: 'result', ok: true, cash: true, pts: null, text: 'Tu gagnes le droit de sortir !', blague: 'Profites-en, c’est rare.' }, [g]); await c.wait(700); sfx.coin(); await t.brille(); await parle(c, 'ticket'); if (c.hote.bulle) { W.unlabel(c.hote.bulle); c.hote.bulle = null }
  // le gagnant l'attrape et le lève au-dessus de sa tête
  a.porte(false); b.porte(false); d.c.visible = false; p.play('brandit'); sfx.whoosh(); W.view([0, 4.3, 15.2], [0, 3.05, 0], 900); W.to(a, { x: -3, z: .8 }, 900); W.to(b, { x: 7.2, z: .8 }, 900)
  await W.to(t, { x: 0, y: 4.3, z: 1.7, s: .72, arc: .8 }, 800, 'out'); a.rotation.y = .25; b.rotation.y = -.25; W.shake = .2; sfx.good(); sfx.coin(); confetti(260); let q = 0, n = 0; W.tick(e => { q += e; t.position.y = 4.3 + Math.sin(q * 5) * .07; t.rotation.z = Math.sin(q * 2.5) * .05; if (q > n * 3) { n++; t.brille() } }); await c.wait(2600)
}
async function fin(c) {
  const g = vivants()[0], ordre = [g, ...[...sortis].reverse()].filter(la); for (const id of S.keys()) if (la(id) && !ordre.includes(id)) ordre.push(id); window.classement = ordre; const d = scene(c, 'hangar'); d.c.mets(1); d.c.position.y = 4.7; W.view([0, 3.6, 13], [0, 2.5, 0]); voix(c, { x: -5.2, z: -1.6, s: 1.1 }); for (const x of [-7.4, 3.6, 5.2]) veilleur(W, { x, z: 0, ry: -x * .06 }); music('victoire'); sfx.fanfare(); W.haut = 190
  W.mesh(new W.Boite(2.4, .6, 2), '#e8601c', { y: .3, z: 1.2 }); const verdict = t => { G.querySelector('.verdict')?.remove(); c.add(`<div class="verdict center outline" style="top:30px;color:#ff9a3d">${esc(t)}</div>`) }; const p = perso(g, { y: 10, z: 1.2, s: 1.45, play: 'fall' }); W.to(p, { y: .6 }, 700, 'in').then(() => { p.play('dance'); p.visage('joie'); W.shake = .15 }); confetti(200)
  const best = Math.max(0, ...[...S.values()].map(s => s.bons)), devins = [...S].filter(([id, s]) => best && s.bons === best && la(id)).map(([id]) => id)
  verdict(`${nom(g)} sort du Quai 13 !`)
  ordre.forEach((id, i) => view({ type: 'result', ok: i < 3, rank: i + 1, text: i ? 'Fin de la partie !' : 'Tu sors du Quai 13 !', blague: '' }, [id])); await c.wait(2600); await parle(c, 'gagnant', { nom: nom(g) }); if (c.hote.bulle) { W.unlabel(c.hote.bulle); c.hote.bulle = null } W.haut = 20; await remise(c, d, p, g, verdict)
  c.add(`<div class="rang">${ordre.map((id, i) => `<span><b>${i ? i + 1 + 'e' : '1er'}</b> ${esc(nom(id))}${tous() ? ` · ${s1(Math.floor(S.get(id).pts), 'pt')}` : ''}</span>`).join('')}${!tous() && devins.length ? `<span>🔮 Meilleur pari : ${esc(liste(devins))}</span>` : ''}</div>`)
  const btn = h('<button class="btn" style="right:60px;top:200px">Rejouer</button>'); UI.append(btn); await waitNext('Rejouer', { btn, title: 'Merci d’avoir joué !', emoji: '🔦', sub: p => ordre.includes(p.id) ? `Tu finis ${ordre.indexOf(p.id) ? ordre.indexOf(p.id) + 1 + 'e' : '1er : tu peux rentrer chez toi !'}` : '', auto: auto ? 2500 : 0 })
}
/** Mode « tous » : annonce des quatre qualifiés pour la marelle, avec leur nombre d'épreuves survécues. */
async function finalistes(c, D) { const d = hangar(c, D); d.c.mets(D.length); music('mystere'); signal(); c.question('Les meilleurs passent en demi-finale !'); for (const id of D) { note(id, s1(Math.floor(S.get(id).pts), 'point')); d.P.get(id).play('cheer', 3) } attends(c, 'La demi-finale !', '🏆', 'Regarde la télé'); attends(c, 'Demi-finale !', '🏆', 'Tu es qualifié. Regarde la télé', D); W.view([0, 2.8, 9.5], [0, 2, 0], 900); await parle(c, 'demi'); await c.wait(1200) }
async function partie() {
  const c = new Ctx({ id: 'debout' }); ecoute({ ctx: c }); net.send({ t: 'salon', on: false }); net.send({ t: 'prune' }); S = new Map(online().slice(0, 10).map(p => [p.id, { vie: true, bons: 0, pts: 0, morts: +params.get('morts') || 0 }])); sortis = []; exempts = new Set(); decisif = false; sait = false; mini = MINI[S.size] || [3, 3, 3, 3, 3, 3]; window.etat = S; window.epreuve = null
  const seul = params.get('epreuve'), joue = async (k, f, max) => { window.epreuve = k; const [paris, morts] = await f(c, max); await bilan(c, morts, paris) }; if (!seul) await intro(c)
  const finale = async () => { decisif = true; if (vivants().length > 2) await joue('marelle', marelle); if (vivants().length > 1) await joue('billes', billes); return fin(c) }
  if (seul === 'marelle') [...S.keys()].slice(4).forEach(id => { S.get(id).vie = false; sortis.push(id) })
  if (seul === 'fin') return fin(c); if (seul === 'marelle') return finale()
  if (seul) { const f = EPREUVES[seul]; return f && joue(seul, f, Math.max(1, vivants().length - mini[0])) }
  if (tous()) { // tout le monde joue à tout ; les quatre meilleurs font la marelle, puis les deux premiers le duel final
    const cles = Object.keys(EPREUVES), prog = court ? ['soleil', ...tirage13(cles.slice(1), 5)] : cles; localStorage.quaiVu = JSON.stringify(court ? prog : []); window.programme = prog
    for (const k of prog) await joue(k, EPREUVES[k])
    const R = shuffle(vivants()).sort((a, b) => S.get(b).pts - S.get(a).pts); for (const id of R.slice(4).reverse()) { S.get(id).vie = false; sortis.push(id) }
    await finalistes(c, R.slice(0, 4)); return finale() }
  // élimination : le soleil, puis des épreuves tirées au sort (celles de la dernière partie passent après), Jacques et les chaises en rattrapage
  const suite = tirage13(['biscuits', 'saut', 'dalles', ...NEUVES], 7), faites = ['soleil']; for (const [i, k] of ['soleil', ...suite, 'jacques', 'chaises'].entries()) { const max = vivants().length - mini[Math.min(i, 5)]; if (max > 0) { if (i) faites.push(k); await joue(k, EPREUVES[k], max) } } localStorage.quaiVu = JSON.stringify(faites)
  while (vivants().length > 4) await joue('corde', corde)
  await finale()
}

// ---------- accueil ----------
const LOGO = `<div class="logo dd">${['Quai', '13'].map((l, k) => `<div class="${k ? 'bas' : ''}">${[...l].map((x, i) => `<i style="animation-delay:${(i + k * 6) * .09}s;color:${k ? '#ff8a3a' : '#fff'}">${x === ' ' ? '&nbsp;' : x}</i>`).join('')}</div>`).join('')}</div>`
function lobby() {
  return new Promise(res => {
    G.innerHTML = UI.innerHTML = FX.innerHTML = LAB.innerHTML = ''; tray(false); net.send({ t: 'salon', on: true }); W.haut = 20; music('accueil'); ambiance(null)
    const qr = h('<div class="lobby-qr panel" style="top:400px" ><div class="qr"></div><p>Scanne pour jouer !</p><small style="font-size:44px;font-weight:900"></small></div>'), montre = () => { const u = urls[urlI % urls.length]; if (u) { qr.querySelector('.qr').innerHTML = u.qr; qr.querySelector('small').textContent = 'Code : ' + u.code } }; qr.onclick = () => { urlI++; montre() }; montre()
    const duree = h('<button class="duree"></button>'), go = h('<button class="btn" style="left:80px;top:965px;width:500px;font-size:44px"></button>'); const choix = h(`<div class="modes">${[['tous', '🧟', 'On revit', 'On meurt, on revient'], ['elimination', '💀', 'Élimination', 'Mort ? C’est fini']].map(([k, e, t, s]) => `<button data-m="${k}"><i>${e}</i><b>${t}</b><small>${s}</small></button>`).join('')}</div>`), regle = m => { mode = m; localStorage.modeQuai = m; for (const b of choix.children) b.classList.toggle('on', b.dataset.m === m); duree.style.display = m === 'tous' ? '' : 'none'; duree.innerHTML = `<b>${court ? 'Partie courte' : 'Partie longue'}</b><small>${court ? '6 épreuves' : '15 épreuves'}</small>`; sent.clear(); if (nb) maj() }; for (const b of choix.children) b.onclick = () => { sfx.pop(); regle(b.dataset.m) }; duree.onclick = () => { court = !court; localStorage.quaiCourt = court ? 1 : 0; sfx.pop(); regle(mode) }; choix.append(duree)
    G.append(h(`<div style="left:20px;width:660px;top:30px">${LOGO}</div>`), qr, go, choix); prepare()
    const d = W.env('hangar', { dx: 2.7 }), cast = new Map(), sent = new Map(), rid = nouveauRid(); W.view([0, 4.4, 15.4], [0, 3.3, 0]); veilleur(W, { x: -2.6, z: -1.4, ry: .3 }); veilleur(W, { x: 8, z: -1.4, ry: -.4 }); d.c.mets(0, 'INSCRITS'); let boss, nb = 0
    const maj = () => {
      const n = players.length, k = n > 5 ? Math.ceil(n / 2) : n; if (n !== nb) d.c.mets(nb = n, 'INSCRITS')
      for (const [id, m] of cast) { const p = byId.get(id); if (!p || m.key !== JSON.stringify(p.avatar) + p.name) { W.unlabel(m.l); W.remove(m.p); cast.delete(id) } }
      players.forEach((p, i) => { const r = i < k ? 0 : 1, q = r ? n - k : k, x = 2.7 + ((r ? i - k : i) - (q - 1) / 2) * 1.75, z = r ? 2.9 : .4; let m = cast.get(p.id)
        if (!m) { const o = W.perso(p.avatar, { x, y: 12, z, s: 1.05, play: 'fall' }), l = h(`<div class="et" style="pointer-events:auto;cursor:pointer" title="Cliquer pour retirer">${esc(p.name)}</div>`); LAB.append(l); l.onclick = () => { if (confirm(`Retirer ${p.name} de la partie ?`)) net.send({ t: 'kick', id: p.id }) }; W.label(o, l, 2.15); m = { p: o, l, key: JSON.stringify(p.avatar) + p.name }; cast.set(p.id, m); W.to(o, { x, y: 0, z }, 750, 'in').then(() => { sfx.boing(); W.shake = .06; o.play(pick(['cheer', 'wave']), 2) }); sfx.join() } else W.to(m.p, { x, y: 0, z }, 400); m.l.style.opacity = p.on ? 1 : .4 })
      const pret = online().length > 3; go.disabled = !pret; go.textContent = pret ? 'C’est parti !' : 'Il faut 4 joueurs'; boss = online()[0]?.id
      for (const p of players) { const k = p.on ? `${p.id === boss}${p.name}${pret}` : ''; if (k && sent.get(p.id) !== k) view({ type: 'wait', title: `Salut ${p.name} !`, emoji: '👋', sub: p.id === boss ? pret ? 'Tu es le chef 👑 Tout le monde est là ?' : 'Tu es le chef 👑 Il faut 4 joueurs.' : 'On attend les autres…', btn: p.id === boss && pret ? 'C’est parti !' : null, mode: p.id === boss ? mode : null, edit: true, rid }, [p.id]); sent.set(p.id, k) }
    }
    W.tick(dt => { for (const m of cast.values()) if (m.p.state === 'idle' && Math.random() < dt * .13) m.p.play(pick(['wave', 'dance', 'cheer', 'think']), rnd(1.5, 3)) }); let cause = 4; W.tick(dt => { cause -= dt; if (cause < 0) { cause = rnd(5, 8); const L = [...cast.values()].filter(m => m.p.state === 'idle'); if (L.length) dit(pick(L).p, 'salon', { dy: 2.6, son: false }) } })
    const part = () => { if (online().length < 4) return; ecoute({ players: null, input: null, next: null }); LAB.innerHTML = ''; res() }; ecoute({ players: maj, input: m => { if (m.rid !== rid || m.pid !== boss) return; if (m.v?.mode) { sfx.pop(); regle(m.v.mode) } else part() }, next: part }); go.onclick = part; maj(); regle(mode)
  })
}
async function main() {
  await loaded; urls = (await infos(t => { const e = document.querySelector('#etatNet'); if (e) e.textContent = t })).urls; await porte(); demarre(); $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 700)
  addEventListener('keydown', e => { if (e.key.toLowerCase() !== 'k' || e.repeat || e.metaKey || e.ctrlKey || window.epreuve === 'soleil') return; regleSon(t => { document.querySelector('.reglage')?.remove(); const b = h(`<div class="reglage panel">${esc(t)}</div>`); document.querySelector('#stage').append(b); setTimeout(() => b.remove(), 9000) }) })
  if (auto) prepare()
  if (auto) while (online().length < (+params.get('auto') || 3)) await new Promise(r => setTimeout(r, 200))
  for (;;) {
    if (!auto) await lobby()
    window.onbeforeunload = auto ? null : e => e.preventDefault() // évite de fermer la partie par accident
    try { await partie(); window.fini = (window.fini || 0) + 1 } catch (e) { console.error('Erreur dans la partie', e.stack || e); window.erreur = String(e.stack || e); FX.append(h('<div class="banner center outline" style="font-size:80px">Oups, petit souci technique !</div>')); await new Promise(r => setTimeout(r, 2500)) }
    ecoute({ ctx: null, input: null, players: null, next: null }); document.body.classList.remove('asking'); window.onbeforeunload = null; if (auto) return
  }
}
main()
