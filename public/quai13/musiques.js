// Les musiques choisies par la famille. Ordre de priorité : un fichier public/sons/biscuits.mp3 ou chaises.mp3, sinon la vidéo YouTube
// dans son lecteur officiel (il faut internet), sinon la musique normale du jeu.
import { music, opts } from '/quai13/sound.js'
const YT = {}
const fichier = {}, lecteur = {}; let boite, api, encours = null, jeton = 0
const attend = ms => new Promise(r => setTimeout(r, ms))
function charge() {
  return api ||= new Promise((ok, ko) => { if (window.YT?.Player) return ok(window.YT); window.onYouTubeIframeAPIReady = () => ok(window.YT); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = ko; document.head.append(s); setTimeout(ko, 12000) })
}
// Une musique par épreuve (sans internet). Un fichier public/sons/<nom>.mp3 (saut, dalles, jacques, corde, billes, marelle) la remplace.
const THEMES = { saut: 'tropical', dalles: 'mystere2', jacques: 'quiz', corde: 'action', billes: 'quiz2', marelle: 'action2' }
export const theme = k => music('=' + (fichier[k] ? k : THEMES[k]))
/** Prépare les morceaux dès l'accueil. */
export async function prepare() {
  for (const k in THEMES) fetch(`/quai13/sons/${k}.mp3`, { method: 'HEAD' }).then(r => { fichier[k] = r.ok }).catch(() => {})
  await Promise.all(Object.keys(YT).map(async k => {
    if (k in fichier) return; fichier[k] = false; try { fichier[k] = (await fetch(`/quai13/sons/${k}.mp3`, { method: 'HEAD' })).ok } catch {} if (fichier[k]) return
    try { const Y = await charge(); if (!boite) { boite = document.createElement('div'); boite.id = 'yt'; document.querySelector('#stage').append(boite) }
      const e = document.createElement('div'), cadre = document.createElement('div'); cadre.className = 'cadre ' + k; cadre.append(e); boite.append(cadre)
      const L = { cadre, pret: false, rate: false }; L.p = new Y.Player(e, { width: 356, height: 200, videoId: YT[k], playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, ...(k === 'soleil' ? {} : { loop: 1, playlist: YT[k] }), origin: location.origin }, events: { onReady: () => { L.pret = true; L.p.setVolume(75) }, onError: ev => { L.rate = ev.data; if (encours === k) { silence(); music(L.secours) } } } }); lecteur[k] = L } catch { /* pas d'internet : musique du jeu */ }
  }))
}
/** Lance le morceau k ; se termine quand on l'entend vraiment (ou quand la musique de secours a pris le relais). */
export async function piste(k, secours) {
  const j = ++jeton; if (fichier[k]) return music(k); const L = lecteur[k]; if (!L?.pret || L.rate) return music(secours)
  L.secours = secours; encours = k; music(null); L.cadre.classList.add('joue'); opts.music ? L.p.unMute() : L.p.mute(); L.p.playVideo()
  for (let i = 0; i < 35; i++) { await attend(100); if (j !== jeton || L.rate) return; if (L.p.getPlayerState() === 1) return } silence(); music(secours)
}
/** Coupe tout de suite le morceau YouTube. */
export function silence() { jeton++; if (!encours) return; const L = lecteur[encours]; encours = null; try { L.p.pauseVideo() } catch {} L.cadre.classList.remove('joue') }
// ---------- le bruitage de la poupée. Avec la vidéo : quatre mots séparés, « green light » (0 et 2) et « red light » (1 et 3), lancés un par un.
// Avec un fichier soleil.mp3 : une seule phrase, et la poupée se retourne quand elle finit (seconde réglable à l'oreille avec la touche K).
const MOTS = [[0, .08, 1.25], [2.28, 2.36, 3], [4.24, 4.32, 5.85], [6.88, 6.96, 7.9]] // [on lance ici, on l'entend ici, c'est fini ici]
let suivantMot = 0, enCours = null
const son = new Audio(); let vu = -1, quand = 0, debit = 1, chante = false
export const tourneA = () => +localStorage.soleilTourne || 5
export const comptine = {
  /** Vrai si on peut lancer les mots un par un (vidéo chargée, pas de fichier de la famille). */
  get mots() { const L = lecteur.soleil; return !fichier.soleil && !!L?.pret && !L.rate },
  /** Lance « green light » ('vert') ou « red light » ('rouge'). La vidéo attend déjà en pause juste avant le mot : il part tout de suite (répond alors true). */
  mot(q) {
    const L = lecteur.soleil, r = q === 'rouge' ? 1 : 0; jeton++; L.cadre.classList.add('joue'); opts.music ? L.p.unMute() : L.p.mute()
    const pret = encours === 'soleil' && enCours === null && suivantMot % 2 === r; if (!pret) { if (suivantMot % 2 !== r) suivantMot = (suivantMot + 1) % 4; L.p.setPlaybackRate(1); L.p.seekTo(MOTS[suivantMot][0], true) }
    encours = 'soleil'; enCours = suivantMot; L.p.playVideo(); return pret },
  /** Le mot demandé vient-il de commencer, pour de vrai, dans les haut-parleurs ? */
  get entendu() { const L = lecteur.soleil; if (enCours === null || L.p.getPlayerState() !== 1) return false; const t = L.p.getCurrentTime(), [a, b, c] = MOTS[enCours]; return t >= b - .02 && t < c },
  get libre() { return enCours === null },
  /** À appeler sans arrêt : met en pause à la fin du mot et se place juste avant le suivant. */
  suit() { if (enCours === null || encours !== 'soleil') return; const L = lecteur.soleil, t = L.p.getCurrentTime(), [a, , c] = MOTS[enCours]; if (L.p.getPlayerState() === 1 && t >= c && t < c + 1.2) { L.p.pauseVideo(); suivantMot = (enCours + 1) % 4; enCours = null; L.p.seekTo(MOTS[suivantMot][0], true) } },
  get prete() { const L = lecteur.soleil; return !!(fichier.soleil || (L?.pret && !L.rate)) },
  /** Relance la phrase du début, plus ou moins vite. */
  joue(v = 1) { jeton++; chante = true; vu = -1; quand = performance.now(); debit = v; if (fichier.soleil) { son.src ||= '/quai13/sons/soleil.mp3'; son.currentTime = 0; son.playbackRate = v; son.play().catch(() => {}); return } encours = 'soleil'; const L = lecteur.soleil; L.cadre.classList.add('joue'); opts.music ? L.p.unMute() : L.p.mute(); L.p.setPlaybackRate(v); L.p.seekTo(0, true); L.p.playVideo() },
  /** Où en est la phrase, en secondes ; -1 tant qu'on n'entend rien. */
  temps() {
    if (!chante) return -1; if (fichier.soleil) return son.paused ? -1 : son.currentTime
    const L = lecteur.soleil, now = performance.now(); if (L.rate || L.p.getPlayerState() !== 1) return -1
    const t = L.p.getCurrentTime(); if (vu < 0 && t > 1.5 && now - quand < 1000) return -1 // position d'avant le retour au début
    if (t !== vu) { vu = t; quand = now } return vu + Math.min(.6, (now - quand) / 1000 * debit) },
  coupe() { chante = false; enCours = null; son.pause(); if (encours === 'soleil') silence() },
}
/** Touche K : une fois pour écouter la phrase, une seconde fois quand elle finit. */
export function regle(dis) {
  if (comptine.mots) return dis('Rien à régler : la poupée suit le son toute seule.')
  if (!comptine.prete) return dis('Le bruitage n’est pas encore chargé.')
  if (!chante) { comptine.joue(); return dis('Écoute… Appuie encore sur K quand la phrase finit !') }
  const t = comptine.temps(); comptine.coupe(); if (t < .5) return dis('Raté : appuie sur K et recommence.'); localStorage.soleilTourne = t.toFixed(2); dis(`Réglé ! La poupée se retourne à ${t.toFixed(1).replace('.', ',')} s.`)
}
setInterval(() => { son.muted = !opts.music; const L = encours && lecteur[encours]; if (L) try { opts.music ? L.p.unMute() : L.p.mute() } catch {} }, 400)
window.pistes = () => Object.fromEntries(Object.keys(YT).map(k => [k, { fichier: fichier[k], pret: lecteur[k]?.pret, erreur: lecteur[k]?.rate, etat: lecteur[k]?.p?.getPlayerState?.(), t: lecteur[k]?.p?.getCurrentTime?.() }]))
