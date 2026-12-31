import { FilTele } from '/quai13/relais.js'
import { h, esc, shuffle, sample, clamp, int, pick, OPT, LETTERS, anim, fmt, rnd } from '/quai13/lib.js'
import { avatarSVG, COLORS } from '/quai13/avatar.js'
import { World, loaded, thumb } from '/quai13/world.js'
import { sfx, unlock, music, ambiance, toggleMusic, opts } from '/quai13/sound.js'
import { vanne } from '/quai13/data/blagues.js'

// Moteur commun avec le tournoi : réseau, bulles, chronos, caméra. Les règles du jeu sont dans tv.js.
export const $ = s => document.querySelector(s)
export const G = $('#game'), UI = $('#ui'), TRAY = $('#tray'), FX = $('#fx'), LAB = $('#lab')
export let W // monde 3D
export const demarre = () => { W = window.W = new World($('#monde')); connect(); return W }
export const HOST = { c: 7, s: 0, l: 5, k: 2, e: 2, m: 0, h: 10, x: 0, o: 2 } // Monsieur Ressort
export const tray = on => { TRAY.classList.toggle('off', !on); W.barGoal = on ? 40 : -260 }
export const params = new URLSearchParams(location.search)
export let players = [], byId = new Map()
export const vite = params.has('vite') ? .15 : 1 // ?vite : parties accélérées pour tester
export let ctx = null; let onInput = null, onPlayers = null, RID = Date.now() % 1e9

// ---------- mise à l'échelle 1920×1080 ----------
const fit = () => { const s = Math.min(innerWidth / 1920, innerHeight / 1080); $('#stage').style.transform = `scale(${s}) translate(-50%,-50%)` }
addEventListener('resize', fit); fit()

// ---------- réseau ----------
let ws
export const ecoute = o => { if ('input' in o) onInput = o.input; if ('players' in o) onPlayers = o.players; if ('next' in o) pressNext = o.next; if ('ctx' in o) ctx = o.ctx }
export const nouveauRid = () => ++RID
export const ridCourant = () => RID
export const net = { send: m => ws?.readyState === 1 && ws.send(JSON.stringify(m)) }
function connect() {
  ws = new FilTele()
  ws.onopen = () => net.send({ t: 'tv' })
  ws.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.t === 'players') { players = m.players; byId = new Map(players.map(p => [p.id, p])); onPlayers?.(); updateTray() }
    if (m.t === 'input') onInput?.(m)
    if (m.t === 'replaced') { ws.onclose = null; document.body.innerHTML = '<h1 style="color:#fff;text-align:center;padding-top:40vh;font-size:5vw">Le jeu est ouvert dans une autre fenêtre</h1>' }
  }
  ws.onclose = () => setTimeout(connect, 800)
}
/** Rôles secrets : joints à chaque écran du téléphone concerné, pour survivre à une reconnexion. */
export const secrets = new Map()
export const view = (v, to = null) => { for (const id of to || players.map(p => p.id)) net.send({ t: 'view', to: [id], view: { ...v, secret: secrets.get(id) || null } }) }
export const online = () => players.filter(p => p.on)

// ---------- barre des joueurs ----------
function updateTray() {
  const old = new Map([...TRAY.children].map(e => [e.dataset.id, e]))
  for (const p of players) {
    let e = old.get(p.id); old.delete(p.id)
    if (!e) { e = h(`<div class="tp" data-id="${p.id}"><div class="n"></div></div>`); TRAY.append(e) }
    e.children[0].textContent = p.name
    e.classList.toggle('off', !p.on)
  }
  old.forEach(e => e.remove()); W.setTeam(players); TRAY.style.setProperty('--gap', W.gap + 'px')
}
export const trayOf = id => TRAY.querySelector(`[data-id="${id}"]`)

// Tête que fait celui qui parle, selon la réplique (expressions de visage.js). 'crise' = il s'énerve pour de bon.
const HUMEUR = { attente: ['blase', 'doute', 'agace'], lent: ['agace', 'colere', 'blase'], personne: ['crise'], tousBon: ['doute', 'choc'], rate: ['sadique', 'colere', 'blase', 'sadique'], aide: ['charme'], chefDebut: ['charme'], chefRate: ['rage'], chefBon: ['joie'], poisonDoute: ['panique', 'doute'], poisonMort: ['degout'], poisonFier: ['joie'], radeauPeur: ['panique'], radeauReste: ['sadique'], coupable: ['sadique'], suspect: ['doute', 'choc'], procureur: ['colere'], jugeLibre: ['agace'], baron: ['blase'], baronRevient: ['rage'], baronSigne: ['agace'], bombePasse: ['panique'], bombeRecu: ['panique'], bombeMort: ['choc'], blocPatient: ['panique'], blocAie: ['rage'], blocOK: ['joie'], blocRate: ['fou'], cobaye: ['panique'], decollage: ['choc'], dessin: ['degout', 'agace'], elu: ['choc', 'colere'], voleur: ['sadique'], leader: ['joie', 'charme'], podium1: ['joie'], podium2: ['agace'], podium3: ['blase'], dernier: ['pleure', 'rage'], coeurNotaire: ['sadique'], coeurVivant: ['colere'], notaire: ['blase'], cartes: ['sadique'], zombieGens: ['panique'], papy: ['colere'], gardien: ['sadique'], ordre: ['blase'], pif: ['doute'] }
/** Il devient agacé, puis rouge, puis il explose. La caméra s'approche si elle est libre. */
async function crise(o, cam = true) {
  const T = ms => new Promise(r => setTimeout(r, ms)), ici = () => o.parent && o.humeur, P = W.pos.toArray(), A = W.at.toArray(), F = W.fov, id0 = W.vue
  o.visage('agace', 0, { vite: 5 }); await T(650); if (!ici()) return
  if (cam && W.vue === id0) W.gros(o, { d: 4.7, bas: .52, haut: .15, ms: 900, pousse: 0, roulis: -.04 }); const id = W.vue
  if (cam && id !== id0) { const a = ctx?.aide; if (a?.bulle) { W.unlabel(a.bulle); a.bulle = null } for (const l of W.labels) if (l.el === o.bulle) W.anim(700, k => { l.dx = 560 * k; l.dy = .72 * o.scale.y + .3 * k }) } // la bulle se décale pour laisser voir le visage
  o.visage('colere', 0, { vite: 5 }); sfx.creak({ v: .25 }); await T(950); if (!ici()) return
  o.visage('rage'); sfx.sizzle({ v: .7 }); sfx.stomp(); W.shake = .14; await T(2300); if (!ici()) return
  o.visage('agace', 0, { vite: 3 }); if (cam && W.vue === id) W.view(P, A, 700, F); await T(1500); if (ici() && o.humeur === 'agace') o.visage()
}
/** Fait parler un personnage dans une bulle (jamais de voix). quoi : une clé de data/blagues.js, une liste, ou un texte. */
export function dit(o, quoi, { ms, cri = false, dy, large, son = true, v, ...vars } = {}) {
  if (!o?.parent) return; const t = vanne(quoi, vars); if (!t) return
  if (o.bones) { // la bouche bouge pendant qu'il « parle », et le visage suit
    o.parle = .5 + t.length * .045; const L = v === undefined ? HUMEUR[quoi] : v && [v], n = L ? pick(L) : v === undefined && cri ? (/fall|run/.test(o.state) ? 'panique' : 'rage') : null, sec = Math.max(ms || 0, 1500 + t.length * 50) / 1000
    if (n === 'crise') crise(o, ctx?.hote === o); else if (n) o.visage(n, sec)
  }
  if (o.bulle) W.unlabel(o.bulle)
  if (dy == null) { const b = new W.Box().setFromObject(o); dy = b.max.y - o.getWorldPosition(b.min.clone()).y + .28 }
  const e = o.bulle = h(`<div class="bulle ${cri ? 'cri' : ''}"><div>${esc(t)}</div><i></i></div>`); LAB.append(e); W.label(o, e, dy)
  // assez gros pour être lu à 6 ou 7 mètres ; les longues phrases sont un peu réduites pour ne pas cacher le décor
  const taille = cri ? (t.length > 45 ? 62 : 80) : t.length > 90 ? 48 : t.length > 50 ? 54 : 60; e.style.fontSize = taille + 'px'
  large = large ? large * 1.55 : o === ctx?.hote ? 600 : 0; if (large) e.style.maxWidth = large + 'px'
  const rg = document.createRange(); rg.selectNodeContents(e.firstChild); const zoom = e.firstChild.offsetWidth / (e.firstChild.getBoundingClientRect().width || 1), lg = Math.ceil(rg.getBoundingClientRect().width * zoom); if (lg) e.style.width = lg + 92 + 'px' // bulle ajustée au texte
  let moi; for (const l of W.labels) if (l.el === e) {
    l.box = [e.offsetWidth, e.offsetHeight + 34]; moi = l
    // sur le plateau, la question est juste au-dessus : la bulle passe sous le menton pour laisser voir le visage
    if (ctx && (o === ctx.hote || o === ctx.aide) && W.libre(l) < 0) { l.bas = true; l.dy = .72 * o.scale.y; e.classList.add('bas'); const op = G.querySelector('.opts'); l.max = op ? op.offsetTop - 14 : 1e4 } // sans cacher les réponses
  }
  if (o.bones && !moi.bas && W.libre(moi) < 0) { const [p, s] = W.tete(o), b = o.getWorldPosition(p.clone()).y; moi.bas = true; moi.dy = p.y - .5 * s - b; e.classList.add('bas'); const op = G.querySelector('.opts'); moi.max = op ? op.offsetTop - 14 : 900 } // gros plan : la bulle passe sous le visage
  // deux bulles qui se chevauchent : la nouvelle remplace l'ancienne
  const R1 = W.ecran(moi); for (const l of [...W.labels]) if (l !== moi && l.el.classList.contains('bulle')) { const R2 = W.ecran(l); if (Math.abs(R1[0] - R2[0]) < (moi.box[0] + l.box[0]) / 2 && R1[1] - moi.box[1] < R2[1] && R2[1] - l.box[1] < R1[1]) { if (l.o.bulle === l.el) l.o.bulle = null; W.unlabel(l.el) } }
  if (son) sfx.pop({ v: .4, r: cri ? .7 : 1.2 })
  setTimeout(() => { W.unlabel(e); if (o.bulle === e) o.bulle = null }, Math.max(ms || 0, 1500 + t.length * 50))
}
// ---------- contexte donné à chaque mini-jeu ----------
export class Abort extends Error {}
export class Ctx {
  constructor(game, mult = 1) { this.game = game; this.mult = mult; this.gained = {}; this.dead = false; this.killers = new Set(); this.stage = G; this.ui = UI; this.sfx = sfx; this.w = W; this.ambiance = ambiance }
  get players() { return online() }
  player(id) { return byId.get(id) }
  kill() { this.dead = true; for (const k of this.killers) k(new Abort()); this.killers.clear() }
  _p(fn) { // promesse annulable
    const P = new Promise((res, rej) => {
      if (this.dead) return rej(new Abort())
      let clean; const k = e => { clean?.(); rej(e) }
      this.killers.add(k)
      clean = fn(v => { this.killers.delete(k); clean?.(); res(v) })
    })
    P.catch(() => {}); return P
  }
  wait(ms) { ms *= vite; return this._p(ok => { const t = setTimeout(ok, ms); return () => clearTimeout(t) }) }
  /** Boucle d'animation : fn(dt, t) en secondes, s'arrête quand fn renvoie true. */
  loop(fn) {
    return this._p(ok => {
      let last = performance.now(), t = 0, stop = false, r, to
      const step = () => {
        cancelAnimationFrame(r); clearTimeout(to); if (stop) return
        const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; t += dt
        if (fn(dt, t)) return ok()
        r = requestAnimationFrame(step); to = setTimeout(step, 100)
      }
      r = requestAnimationFrame(step); to = setTimeout(step, 100)
      return () => { stop = true; cancelAnimationFrame(r); clearTimeout(to) }
    })
  }
  // animations 3D annulables (voir world.js)
  to(...a) { return this._p(ok => { W.to(...a).then(ok) }) }
  view(...a) { return this._p(ok => { W.view(...a).then(ok) }) }
  anim(...a) { return this._p(ok => { W.anim(...a).then(ok) }) }
  label(o, html, dy) { const e = h(html); LAB.append(e); return W.label(o, e, dy) }
  dit(...a) { if (!this.dead) dit(...a) }
  /** Un joueur au hasard parmi une liste d'identifiants. */
  nom(ids) { const l = ids.map(i => byId.get(i)).filter(Boolean); return l.length ? pick(l).name : null }
  host(o = {}) { return this.hote = W.perso(HOST, { x: -3.7, y: .3, z: .4, s: 1.05, ry: .35, play: 'idle', ...o }) }
  /** Plateau de jeu télé : animateur + objet qui tourne. Cadrage pensé pour laisser les réponses en bas. */
  studio(obj, o = {}) {
    W.env('plateau'); W.view([0, 2.1, 10.2], [0, .35, 0]); const host = this.host(); host.play('wave', 1.8)
    let it = null; if (obj) { it = W.add(obj, { y: .55, s: 1.25, ...o }); W.tick((d, t) => { it.rotation.y = Math.sin(t * .9) * .6; it.position.y = (o.y ?? .55) + Math.sin(t * 2) * .07 }) }
    const m = W.perso({ c: 8, s: 2, l: 0, k: 2, e: 2, m: 0, h: 10, x: 0, o: 1 }, { x: 3.7, y: .3, z: .4, ry: -.35 }); W.tick((d, t) => { if (Math.floor(t * .23) % 3 === 1 && m.state === 'idle') m.play('dance', 2) })
    let tic = rnd(5, 10); W.tick(d => { if ((tic -= d) < 0) { tic = rnd(8, 15); if (!host.humeur) host.visage(pick(['charme', 'doute', 'blase', 'sadique', 'agace', 'fou']), 1.9) } }) // petites grimaces entre deux phrases
    this.aide = m; return { host, it, aide: m }
  }
  img(name, o) { return `<img class="th" src="${thumb(name, o)}">` }
  clear() { G.innerHTML = ''; UI.innerHTML = ''; FX.innerHTML = '' }
  tray(on) { tray(on) }
  add(html) { const e = h(html); G.append(e); return e }
  question(t) { UI.querySelector('.question')?.remove(); W.haut = 158; if (t) { const e = h(`<div class="question panel">${esc(t)}</div>`); UI.append(e); W.haut = Math.max(158, 42 + e.offsetHeight) } }
  async banner(t, ms = 1300) { const e = h(`<div class="banner center outline">${esc(t)}</div>`); FX.append(e); await this.wait(ms); e.remove() }
  confetti(n = 90) { confetti(n) }
  phones(v, to) { view({ type: 'wait', ...v }, to) }
  avatar(p, o) { return avatarSVG(p.avatar, o) }

  /** Pose une question aux téléphones. Renvoie Map(id → { v, t }).
   *  v : { type: 'choice'|'number'|'text'|'draw'|'sequence'|'tap'|'hold'|'stop', ... } */
  ask(v, { dur = 20, who = null, per = null, early = true, live = null, timer = true, until = null, muet = false, joker = null } = {}) {
    const rid = ++RID, answers = new Map(), t0 = performance.now()
    const targets = who || players
    for (const p of targets) view({ ...v, ...(per ? per(p) : {}), rid, dur }, [p.id])
    document.querySelectorAll('#tray .ok, #lab .ok').forEach(e => e.classList.remove('ok'))
    if (!live) document.body.classList.add('asking')
    let tm; if (timer) { tm = h(`<div class="timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="#fff6e3" stroke="#241a3d" stroke-width="14"/><circle class="arc" cx="50" cy="50" r="42" fill="none" stroke="#ffc93c" stroke-width="7" pathLength="100" stroke-dasharray="100"/></svg><b></b></div>`); UI.append(tm) }
    return this._p(ok => {
      let lastS = -1, endAt = 0, nag = 0, bla = 0
      const iv = setInterval(() => {
        const el = (performance.now() - t0) / 1000, left = Math.max(0, dur - el), s = Math.ceil(left)
        if (tm) { tm.querySelector('.arc').style.strokeDashoffset = 100 - left / dur * 100; if (s !== lastS) { tm.querySelector('b').textContent = s; if (s <= 5 && s > 0) { sfx.tick(); tm.classList.add('vite') } } }
        lastS = s
        const on = targets.filter(p => byId.get(p.id)?.on), miss = on.filter(p => !answers.has(p.id))
        if (!live && !muet && !nag && on.length > 1 && miss.length === 1 && el > Math.min(9, dur * .4)) { nag = 1; this.dit(this.hote, 'lent', { nom: miss[0].name }) }
        if (!live && !muet && !bla && el > 2.2) { bla = 1; if (Math.random() < .4) this.dit(this.hote, 'attente'); else if (Math.random() < .25) this.dit(this.aide, 'aide') }
        if (early && !endAt && answers.size && on.every(p => answers.has(p.id))) endAt = el + .5
        if (until?.(el) || el > dur + .9 || (endAt && el > endAt)) ok(answers)
      }, 80)
      const moi = onInput = m => {
        if (m.rid !== rid || !byId.has(m.pid)) return
        const t = (performance.now() - t0) / 1000
        if (live) live(m.pid, m.v, t)
        if (!m.final && joker && !answers.has(m.pid)) return joker(m.pid, answers, { rid, dur: Math.max(1, dur - t), v: m.v })
        if (m.final && !answers.has(m.pid)) { answers.set(m.pid, { v: m.v, t: Math.min(t, dur) }); trayOf(m.pid)?.classList.add('ok'); LAB.querySelector(`[data-ok="${m.pid}"]`)?.classList.add('ok'); if (!live) { sfx.pop(); W.react(m.pid, 'cheer', .7) } }
      }
      return () => { clearInterval(iv); if (onInput === moi) onInput = null; tm?.remove(); document.body.classList.remove('asking') }
    })
  }
  /** Distribue les points. map : Map(id → { pts, ok?, text? }) */
  results(map) {
    const add = {}
    this.tray(true)
    for (const p of players) {
      const r = map.get(p.id) || { pts: 0 }, pts = Math.round((r.pts || 0) / 10) * 10 * this.mult
      if (pts) add[p.id] = pts
      this.gained[p.id] = (this.gained[p.id] || 0) + pts
      const e = trayOf(p.id); if (e && p.on) { const x = h(`<div class="plus ${pts ? '' : 'zero'}">${pts ? '+' + pts : '0'}</div>`); e.append(x); setTimeout(() => x.remove(), 2400) }
      const good = r.ok ?? pts > 0; W.react(p.id, good ? 'cheer' : 'sad', 2.6, good ? 'bouche1' : 'triste')
      view({ type: 'result', ok: good, pts, text: r.text || '', blague: Math.random() < .6 ? vanne(good ? 'telBon' : 'telRate') : '' }, [p.id])
    }
    net.send({ t: 'score', add })
  }
  pins(el, ids) { const b = h('<div class="pins"></div>'); ids.forEach((id, i) => { const p = byId.get(id); if (p) b.append(h(`<span style="animation-delay:${i * .06}s">${avatarSVG(p.avatar)}</span>`)) }); el.append(b) }
  /** Question à choix complète : affiche, attend, révèle, donne les points.
   *  options : [{ label, emoji? }], la bonne réponse = index `answer`. */
  async quiz({ q, options, answer, dur = 20, pts = 200, after = '', keepMedia = false }) {
    if (!keepMedia) G.innerHTML = ''
    this.question(q); this.tray(true)
    const cols = options.length > 4 ? 3 : 2
    const box = this.add(`<div class="opts c${cols}">${options.map((o, i) => `<div class="opt" style="background-color:${OPT[i]}"><b>${LETTERS[i]}</b>${o.th ? `<img class="th" src="${o.th}">` : ''}<span>${esc(o.label)}</span></div>`).join('')}</div>`)
    ;[...box.children].forEach((e, i) => anim(e, [{ transform: 'scale(0)' }, { transform: 'scale(1.06)' }, { transform: 'none' }], { duration: 380, delay: i * 90, fill: 'backwards' }))
    const ans = await this.ask({ type: 'choice', q, options: options.map((o, i) => ({ ...o, color: OPT[i], letter: LETTERS[i] })) }, { dur })
    options.forEach((_, i) => this.pins(box.children[i], [...ans].filter(([, a]) => a.v === i).map(([id]) => id)))
    sfx.roll(.9); await this.wait(1300)
    options.forEach((_, i) => box.children[i].classList.add(i === answer ? 'oui' : 'non'))
    const res = new Map(); let n = 0
    for (const [id, a] of ans) if (a.v === answer) { n++; res.set(id, { pts: pts * (.8 + .2 * (1 - a.t / dur)), ok: true, text: 'Bonne réponse !' }) }
    for (const p of players) if (!res.has(p.id)) res.set(p.id, { pts: 0, ok: false, text: `C'était : ${options[answer].label}` })
    n ? sfx.good() : sfx.bad(); this.reagit([...res].filter(([id, x]) => !x.ok && ans.has(id)).map(x => x[0]), n)
    if (after) this.question(after); this.onReveal?.(n)
    this.results(res); await this.wait(after ? 4600 : 3200)
    return ans
  }
  /** L'animateur commente : rates = joueurs qui se sont trompés, n = nombre de bonnes réponses. */
  reagit(rates, n) { if (!n) { sfx.trombone({ v: .4, t: .3 }); this.dit(this.hote, 'personne') } else if (!rates.length) this.dit(this.hote, 'tousBon'); else this.dit(this.hote, 'rate', { nom: this.nom(rates) }) }
  /** Points selon le rang : le 1er a `max`, le dernier `min`. */
  rankPoints(i, n, max = 1000, min = 200) { return n < 2 ? max : max - (max - min) * i / (n - 1) }
}

export function confetti(n) {
  for (let i = 0; i < n; i++) {
    const e = h(`<div class="conf" style="left:${rnd(0, 1900)}px;top:-50px;background:${pick(COLORS)}"></div>`); FX.append(e)
    anim(e, [{ transform: 'none' }, { transform: `translate(${rnd(-250, 250)}px,1180px) rotate(${rnd(-1400, 1400)}deg)` }], { duration: rnd(2200, 4600), delay: rnd(0, 900), easing: 'linear' }).then(() => e.remove())
  }
}

// ---------- commandes de l'animateur ----------
let pressNext = null
/** Attend Espace / clic sur la télé, ou le bouton du chef 👑 sur son téléphone. */
export function waitNext(label, { auto = 0, sub = '', c = null, title = 'Regarde la télé', emoji = '📺', img = null, btn = null } = {}) {
  return new Promise((res, rej) => {
    const rid = ++RID; let chef, t
    const sendAll = () => {
      const n = online()[0]?.id; if (n === chef) return; chef = n
      for (const p of players) view({ type: 'wait', title, emoji, img, sub: typeof sub === 'function' ? sub(p) : p.id === n ? 'Tu es le chef de la partie 👑' : sub, btn: p.id === n ? label : null, rid }, [p.id])
    }
    const done = e => { clearTimeout(t); pressNext = null; onInput = null; onPlayers = null; c?.killers.delete(done); btn?.remove(); e ? rej(e) : res() }
    if (c) { if (c.dead) return rej(new Abort()); c.killers.add(done) }
    onPlayers = sendAll; sendAll()
    onInput = m => { if (m.rid === rid && m.pid === chef) done() }
    pressNext = () => done(); if (btn) btn.onclick = () => done()
    if (auto) t = setTimeout(() => done(), auto)
  })
}
const cmd = {
  s: () => pressNext?.(),
  m: () => $('[data-k=m]').classList.toggle('no', !toggleMusic()),
  f: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(),
}
$('#ctrl').onclick = e => { const k = e.target.dataset.k; if (k) { cmd[k](); e.target.blur() } }
$('[data-k=m]').classList.toggle('no', !opts.music)
addEventListener('keydown', e => { unlock(); if (e.repeat || e.metaKey || e.ctrlKey) return; if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pressNext?.() } else cmd[e.key.toLowerCase()]?.() })
addEventListener('pointerdown', unlock)
let mt; addEventListener('mousemove', () => { document.body.classList.add('souris'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('souris'), 2500) })

