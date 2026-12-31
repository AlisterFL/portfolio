// Version en ligne : pas de serveur. La page de la télé tient la partie, les téléphones s'y connectent directement (WebRTC).
// Le service public PeerJS ne sert qu'à les mettre en contact, avec le code de la partie.
import { Peer, QRCode } from './pair.js'
const PRE = 'quai13-fl-', MAX = 10, VIE = 6 * 3600e3, lettres = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const nouveau = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), x => lettres[x % lettres.length]).join('')
const lis = k => { try { return JSON.parse(sessionStorage[k]) } catch { return null } }
const plus_tard = f => setTimeout(f, 0)

// ---------- côté télé ----------
const memo = lis('quai13'), vieux = memo && Date.now() - memo.at < VIE
let code = vieux ? memo.code : nouveau(), tv = null, salon = true, annonce = null
const players = new Map(), WAIT = { type: 'wait', title: 'Tu es dans la partie !', sub: 'Regarde la télé 📺', emoji: '🎉' }
if (vieux) for (const p of memo.players) players.set(p.id, { ...p, ws: null, view: WAIT, viewAt: Date.now() })
const garde = () => { try { sessionStorage.quai13 = JSON.stringify({ at: Date.now(), code, players: [...players.values()].map(({ id, token, name, avatar, score }) => ({ id, token, name, avatar, score })) }) } catch {} }
const send = (ws, m) => ws?.envoie(m), pub = p => ({ id: p.id, name: p.name, avatar: p.avatar, score: p.score, on: !!p.ws })
function sync() { send(tv, { t: 'players', players: [...players.values()].map(pub) }); for (const p of players.values()) send(p.ws, { t: 'you', me: pub(p) }); garde() }
const pushView = p => send(p.ws, { t: 'view', view: p.view, elapsed: (Date.now() - p.viewAt) / 1000, done: !!p.done })
const cleanAvatar = a => { const o = {}; for (const k of ['c', 's', 'l', 'k', 'e', 'm', 'h', 'x', 'o']) o[k] = Math.max(0, Math.min(30, parseInt(a?.[k]) || 0)); return o }
const numero = () => { const pris = new Set([...players.values()].map(p => p.avatar?.n)); let n; do n = 1 + Math.floor(Math.random() * 99); while (pris.has(n)); return n }

function deTele(m) {
  if (m.t === 'tv') sync()
  else if (m.t === 'view') { for (const p of m.to ? m.to.map(id => players.get(id)).filter(Boolean) : players.values()) { p.view = m.view; p.viewAt = Date.now(); p.done = false; pushView(p) } }
  else if (m.t === 'score') { for (const [id, n] of Object.entries(m.add)) { const p = players.get(id); if (p) p.score += Math.round(+n) || 0 } sync() }
  else if (m.t === 'salon') salon = !!m.on
  else if (m.t === 'resetScores') { for (const p of players.values()) p.score = 0; sync() }
  else if (m.t === 'kick') { const p = players.get(m.id); if (p) { players.delete(m.id); send(p.ws, { t: 'kicked' }); sync() } }
  else if (m.t === 'prune') { for (const p of [...players.values()]) if (!p.ws) players.delete(p.id); sync() }
}
/** Un téléphone vient de se connecter. */
function accueille(c) {
  let me = null, vu = Date.now(), fini = false; const ws = { envoie: m => { if (c.open) c.send(m) } }
  const part = () => { if (fini) return; fini = true; clearInterval(iv); if (me && me.ws === ws) { me.ws = null; sync() } try { c.close() } catch {} }, iv = setInterval(() => { if (Date.now() - vu > 14000) part() }, 3000)
  c.on('close', part); c.on('error', part)
  c.on('data', m => {
    vu = Date.now(); if (!m || typeof m !== 'object' || fini) return
    if (m.t === 'ping') return ws.envoie({ t: 'pong' })
    if (m.t === 'hello') { const p = [...players.values()].find(p => p.token === m.token); if (!p) return ws.envoie({ t: 'unknown' }); me = p; p.ws = ws; sync(); pushView(p) }
    else if (m.t === 'join') {
      const name = String(m.name || '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!name) return
      if (!(me && players.has(me.id))) { if ([...players.values()].filter(p => p.ws).length >= MAX) return ws.envoie({ t: 'plein', max: MAX }); if (salon && players.size >= MAX) players.delete([...players.values()].find(p => !p.ws).id) }
      if (me && players.has(me.id)) { me.name = name; me.avatar = { ...cleanAvatar(m.avatar), n: me.avatar.n }; sync(); return pushView(me) }
      me = { id: crypto.randomUUID().slice(0, 8), token: crypto.randomUUID(), name, avatar: { ...cleanAvatar(m.avatar), n: numero() }, score: 0, ws, view: WAIT, viewAt: Date.now() }; players.set(me.id, me); ws.envoie({ t: 'joined', token: me.token }); sync(); pushView(me)
    } else if (m.t === 'input' && me && players.has(me.id)) { if (m.final) { if (m.rid === me.view?.rid) { if (me.done) return; me.done = true } } send(tv, { t: 'input', pid: me.id, rid: m.rid, v: m.v, final: !!m.final }) }
  })
}
/** Le fil de la télé : même mode d'emploi qu'un WebSocket. */
export class FilTele {
  readyState = 1
  constructor() { tv = { envoie: m => plus_tard(() => this.onmessage?.({ data: JSON.stringify(m) })) }; plus_tard(() => this.onopen?.()) }
  send(t) { deTele(JSON.parse(t)) }
}
/** Ouvre la partie auprès du service de mise en contact ; renvoie son adresse et son QR code. */
let peer = null, essais = 0
function ouvre(ok) {
  peer = new Peer(PRE + code, { debug: 0 })
  peer.on('open', () => { essais = 0; annonce?.(''); ok?.(); ok = null }); peer.on('connection', accueille)
  peer.on('disconnected', () => { if (!peer.destroyed) setTimeout(() => { if (peer.disconnected && !peer.destroyed) peer.reconnect() }, 1500) })
  peer.on('error', e => { if (['peer-unavailable', 'webrtc'].includes(e.type)) return; const suite = ok; ok = null; annonce?.('Connexion en cours…'); if (e.type === 'unavailable-id' && ++essais > 5 && !players.size) { code = nouveau(); essais = 0; garde() }
    if (peer.destroyed || e.type === 'unavailable-id') { try { peer.destroy() } catch {} setTimeout(() => ouvre(suite), 2500) } else ok = suite })
}
export async function infos(dis) {
  annonce = dis; garde(); await new Promise(ouvre)
  const url = new URL(`jouer.html?c=${code}`, location.href).href; return { urls: [{ url, code, qr: await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#241a3d', light: '#ffffff' } }) }] }
}

// ---------- côté téléphone ----------
let pt = null
/** Le fil d'un téléphone vers la télé de la partie ?c=CODE. */
export class FilTel {
  readyState = 0
  constructor() {
    const c = (new URLSearchParams(location.search).get('c') || '').toUpperCase().replace(/[^A-Z]/g, ''); if (!c) { location.replace('./'); return }
    this.limite = setTimeout(() => this.coupe(), 12000); if (pt?.destroyed || pt?.disconnected) { try { pt.destroy() } catch {} pt = null }
    if (!pt) { pt = new Peer({ debug: 0 }); pt.on('error', e => { pt.fil?.coupe(e.type) }) } pt.fil = this; pt.open ? this.relie(c) : pt.once('open', () => this.relie(c))
  }
  relie(c) {
    if (this.readyState > 1) return; const k = this.k = pt.connect(PRE + c, { reliable: true })
    k.on('open', () => { clearTimeout(this.limite); this.readyState = 1; this.vu = Date.now(); this.iv = setInterval(() => { if (Date.now() - this.vu > 11000) return this.coupe(); k.send({ t: 'ping' }) }, 3500); document.dispatchEvent(new Event('relie')); this.onopen?.() })
    k.on('data', m => { this.vu = Date.now(); if (m?.t !== 'pong') this.onmessage?.({ data: JSON.stringify(m) }) }); k.on('close', () => this.coupe()); k.on('error', () => this.coupe())
  }
  send(t) { this.k?.open && this.k.send(JSON.parse(t)) }
  coupe(type) { if (this.readyState > 1) return; this.readyState = 3; clearTimeout(this.limite); clearInterval(this.iv); try { this.k?.close() } catch {} document.dispatchEvent(new CustomEvent('perdu', { detail: type })); this.onclose?.() }
}
