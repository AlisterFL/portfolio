import { FilTel } from '/quai13/relais.js'
import { h, esc, shuffle } from '/quai13/lib.js'
import { contour, biscuit } from '/quai13/data/formes.js'
import { PERSO } from '/quai13/data/perso.js'
import { TUTOS, anime } from '/quai13/tutos.js'
import * as THREE from 'three'
import { avatarSVG, randomAvatar, PARTS, COLORS, SKINS, HAIRS, ready, Perso, lights, shoot } from '/quai13/avatar.js'
const app = document.querySelector('#app'), top_ = document.querySelector('#top'), time = document.querySelector('#time'), lost = document.querySelector('#lost')
const store = { get: k => { try { return localStorage[k] } catch {} }, set: (k, v) => { try { v == null ? delete localStorage[k] : localStorage[k] = v } catch {} } }
let ws, me = null, cur = null, cleanup = null, lostT, editing = false
const send = m => ws?.readyState === 1 && ws.send(JSON.stringify(m))

function connect() {
  ws = new FilTel()
  const w = ws
  w.onopen = () => { clearTimeout(lostT); lost.hidden = true; const token = store.get('jeton'); token ? send({ t: 'hello', token }) : me || editor() }
  w.onmessage = e => {
    const m = JSON.parse(e.data)
    if (m.t === 'joined') store.set('jeton', m.token)
    if (m.t === 'unknown' || m.t === 'kicked') { store.set('jeton', null); me = null; top_.hidden = true; oeil.hidden = true; editor() }
    if (m.t === 'plein') { editing = false; wait('🚪', 'Plateau complet !', `Déjà ${m.max} candidats. Demande au chef de retirer quelqu’un, puis recharge la page.`) }
    if (m.t === 'you') { me = m.me; header() }
    if (m.t === 'view') { cur = m; if (!editing) show(m) }
  }
  w.onclose = () => { if (ws !== w) return; clearTimeout(lostT); lostT = setTimeout(() => { lost.hidden = false }, 1200); setTimeout(connect, 700) }
}
// au réveil du téléphone, on se reconnecte tout de suite
document.addEventListener('visibilitychange', () => { if (!document.hidden && ws?.readyState > 1) connect() })
addEventListener('gesturestart', e => e.preventDefault())
addEventListener('contextmenu', e => e.preventDefault())

function header() { top_.hidden = editing; top_.innerHTML = `<div class="a">${avatarSVG(me.avatar)}</div><span>${esc(me.name)}</span><b id="sec"></b>` }

// ---------- création du personnage : 1) le prénom, 2) le look ----------
// onglets : [nom, icône, couleurs [clé, titre, liste], choix en vignettes [clé, titre]]
const ONGLETS = [
  ['Visage', '😀', [['s', 'Peau', SKINS]], [['e', 'Yeux'], ['m', 'Bouche']]],
  ['Cheveux', '💇', [['l', 'Couleur', HAIRS]], [['k', 'Coiffure']]],
  ['Bidules', '🕶️', [], [['x', 'Accessoire']]],
]
const sacs = {}, replique = k => { let r = sacs[k]; if (!r?.length) r = sacs[k] = shuffle(PERSO[k] || PERSO.debut); return r.pop() }
/** Photo du personnage avec une option, cadrée sur ce qu'on change. */
const photos = new Map()
function vignette(a, k, v) {
  const b = { ...a, [k]: v }; if (k !== 'h' && k !== 'o' && k !== 'x') b.h = 0; if (k === 'e' || k === 'm') b.x = 0
  const key = JSON.stringify(b) + (k === 'o'); if (photos.has(key)) return photos.get(key)
  const p = new Perso(b, { shadow: false }); p.t = .4; p.blink = 9; p.update(0); p.rotation.y = -.15
  const cadre = { e: [2.3, 1.2], m: [2.3, 1.14], k: [3.1, 1.28], h: [3.9, 1.42], x: [3, 1.12], o: [4.6, .92] }[k]
  const src = shoot(p, 190, 190, [0, cadre[1] + .1, cadre[0]], [0, cadre[1], 0]); jeter(p)
  if (photos.size > 300) photos.clear(); photos.set(key, src); return src
}
const jeter = p => p.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose() })

function editor() {
  cleanup?.(); cleanup = null; time.innerHTML = ''; document.body.className = ''; editing = true; top_.hidden = true
  let a; try { a = me?.avatar || JSON.parse(store.get('perso') || 'null') } catch {} a = { ...(a || randomAvatar()) }; a.n ??= '?'
  const nom = me?.name || store.get('prenom') || ''
  me ? look(a, nom) : prenom(a, nom)
}
function prenom(a, nom) {
  cleanup?.()
  app.innerHTML = `<div class="titre">Quai<b>13</b></div><label class="carte"><span>Comment tu t'appelles ?</span><input class="name" maxlength="12" placeholder="Ton prénom" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next"></label><button class="go">Suivant</button><div class="scene"><canvas></canvas><div class="dit"></div></div>`
  const inp = app.querySelector('.name'), ok = app.querySelector('.go'), v3 = view3d(app.querySelector('canvas')), parle = bulle(app.querySelector('.dit')); cleanup = v3.stop
  inp.value = nom; v3.set(a, 'wave'); parle('nom', true)
  const maj = () => { ok.disabled = !inp.value.trim() }; maj(); inp.oninput = maj
  const suite = () => { const n = inp.value.trim(); if (!n) return inp.focus(); inp.blur(); store.set('prenom', n); look(a, n) }
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); suite() } }; ok.onclick = suite
}
/** Petite bulle au-dessus du personnage. */
function bulle(el) { let t; return (k, sur) => { if (!sur && Math.random() < .45) return; clearTimeout(t); el.textContent = replique(k); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); t = setTimeout(() => el.classList.remove('on'), 4200) } }
let onglet = 0
function look(a, nom) {
  cleanup?.()
  app.innerHTML = `<div class="scene"><canvas></canvas><div class="dit"></div><button class="qui" aria-label="Changer de prénom">✏️<small>${esc(nom)}</small></button><button class="de" aria-label="Au hasard">🎲<small>Hasard</small></button></div>
  <div class="atelier"><nav>${ONGLETS.map(([n, i], k) => `<button data-o="${k}"><i>${i}</i>${n}</button>`).join('')}</nav><div class="choix"></div></div><button class="go">Je joue !</button>`
  const $ = q => app.querySelector(q), v3 = view3d($('canvas')), parle = bulle($('.dit')), choix = $('.choix'); let file = [], vivant = true
  cleanup = () => { vivant = false; v3.stop() }
  const photo = () => { // une vignette par image pour que le téléphone reste fluide
    if (!vivant) return; const f = file.shift(); if (f) { try { f.img.src = vignette(a, f.k, f.v); f.img.classList.add('la') } catch (e) { console.warn(e) } } requestAnimationFrame(photo)
  }
  const marque = () => choix.querySelectorAll('[data-k]').forEach(b => { const on = a[b.dataset.k] === +b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) })
  const vignettes = () => { file = [...choix.querySelectorAll('.vig')].map(b => ({ img: b.firstChild, k: b.dataset.k, v: +b.dataset.v })) }
  const ouvre = k => {
    onglet = k; const [, , coul, vig] = ONGLETS[k]; app.querySelectorAll('nav button').forEach((b, i) => b.classList.toggle('on', i === k)); choix.scrollTop = 0
    choix.innerHTML = coul.map(([c, t, L]) => `<h3>${t}</h3><div class="pastilles">${L.map((x, i) => `<button data-k="${c}" data-v="${i}" style="background:${x}" aria-label="${t} ${i + 1}"></button>`).join('')}</div>`).join('') +
      vig.map(([c, t]) => `<h3>${t}</h3><div class="vignettes${PARTS[c] === 5 ? ' cinq' : PARTS[c] < 5 ? ' trois' : ''}">${Array.from({ length: PARTS[c] }, (_, i) => `<button class="vig" data-k="${c}" data-v="${i}" aria-label="${t} ${i + 1}"><img alt=""></button>`).join('')}</div>`).join('')
    marque(); vignettes()
  }
  $('nav').onclick = e => { const b = e.target.closest('[data-o]'); if (b) ouvre(+b.dataset.o) }
  choix.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; if (a[k] === +b.dataset.v) return; a[k] = +b.dataset.v; navigator.vibrate?.(8); v3.set(a, 'cheer'); marque(); if (!b.classList.contains('vig')) vignettes(); parle(k) }
  $('.de').onclick = () => { a = { ...randomAvatar(), n: a.n }; v3.set(a, 'dance'); marque(); vignettes(); parle('hasard', true) }
  $('.qui').onclick = () => { store.set('perso', JSON.stringify(a)); prenom(a, nom) }
  app.lastChild.onclick = () => { store.set('prenom', nom); store.set('perso', JSON.stringify(a)); editing = false; cleanup?.(); cleanup = null; app.innerHTML = '<div class="mid"><h2>C’est parti…</h2></div>'; send({ t: 'join', name: nom, avatar: a }) }
  v3.set(a, 'wave'); ouvre(onglet); parle('debut', true); requestAnimationFrame(photo)
}

/** Petit aperçu 3D animé du personnage. */
let gl3
function view3d(cv) {
  if (!gl3) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.toneMapping = THREE.NeutralToneMapping; const sc = new THREE.Scene(), l = lights(sc, r, { shadow: 256 }); l.sun.castShadow = false; gl3 = { r, sc, cam: new THREE.PerspectiveCamera(26, 1, .1, 50) } }
  const { r, sc, cam } = gl3; cv.replaceWith(r.domElement); r.domElement.style.cssText = ''; let p, on = true, last = performance.now(), W = 0, H = 0, t = 0
  const loop = () => { if (!on) return; const n = performance.now(), dt = Math.min(.05, (n - last) / 1000); last = n; t += dt; const w = r.domElement.clientWidth, h = r.domElement.clientHeight; if ((w !== W || h !== H) && w && h) { W = w; H = h; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(0, 1.3, 5.6); cam.lookAt(0, 1.06, 0) } if (p) { p.update(dt); p.rotation.y = Math.sin(t * .8) * .35 } r.render(sc, cam); requestAnimationFrame(loop) }; requestAnimationFrame(loop)
  return { set(a, pose) { if (p) { sc.remove(p); jeter(p) } p = new Perso(a, { shadow: false }); sc.add(p); p.play(pose || 'idle', pose ? 1.1 : 0) }, stop() { on = false; if (p) { sc.remove(p); jeter(p) } } }
}
const wait = (emoji, title, sub = '') => { app.innerHTML = `<div class="mid"><div class="e">${emoji}</div><h2>${esc(title)}</h2><p>${esc(sub)}</p></div>` }

const carte = x => h(`<button style="background:${x.color || '#fff6e3'}">${x.avatar ? `<span class="a">${avatarSVG(x.avatar)}</span>` : ''}<span>${esc(x.label)}</span></button>`)
/** Montre le rôle secret tant que le doigt reste posé sur le bouton. */
const voile = document.body.appendChild(h('<div id="voile" hidden></div>')), oeil = document.body.appendChild(h('<button id="oeil" hidden>👁️ Mon rôle</button>'))
function maintien(b, s, vu) {
  const cache = () => { voile.hidden = true }
  b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch {} voile.className = s.camp; voile.innerHTML = `<div class="e">${s.emoji}</div><h2>${esc(s.titre)}</h2><p>${esc(s.txt)}</p>${s.plus ? `<p class="plus">${esc(s.plus)}</p>` : ''}`; voile.hidden = false; navigator.vibrate?.(15); vu?.() }
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = cache
}
addEventListener('blur', () => { voile.hidden = true })

function show({ view: v, elapsed, done }) {
  voile.hidden = true; oeil.hidden = !v.secret || v.type === 'secret'; if (v.secret) maintien(oeil, v.secret)
  cleanup?.(); cleanup = null; time.innerHTML = ''; document.body.className = ''
  if (document.activeElement?.blur) document.activeElement.blur()
  if (done && v.type !== 'hold' && v.type !== 'tap') return wait('👍', "C'est envoyé !", 'Regarde la télé')
  let sent = false, draft = () => null, tmr; const fins = []
  const left = v.dur ? Math.max(0, v.dur - elapsed) : 0
  const submit = (val, silent) => {
    if (sent) return; sent = true; clearTimeout(tmr)
    send({ t: 'input', rid: v.rid, v: val, final: true }); navigator.vibrate?.(30)
    if (!silent) wait('👍', "C'est envoyé !", 'Regarde la télé')
  }
  const sec = document.querySelector('#sec'); if (sec) sec.textContent = ''
  if (v.dur) {
    if (v.type !== 'rythme') { const fin = performance.now() + left * 1000, maj = () => { const s = sec?.isConnected && !sent ? Math.max(0, Math.ceil((fin - performance.now()) / 1000)) : ''; if (sec) { sec.textContent = s; sec.classList.toggle('vite', s !== '' && s <= 5) } }, iv = setInterval(maj, 200); maj(); fins.push(() => { clearInterval(iv); if (sec) sec.textContent = '' }) }
    if (v.type !== 'rythme') time.innerHTML = '<i></i>'; time.firstChild?.animate([{ transform: `scaleX(${left / v.dur})` }, { transform: 'scaleX(0)' }], { duration: left * 1000, fill: 'forwards' })
    tmr = setTimeout(() => { const d = draft(); if (d != null) submit(d); else if (!sent) { sent = true; wait('⏰', 'Temps écoulé !') } }, left * 1000)
    cleanup = () => { clearTimeout(tmr); fins.forEach(f => f()) }
  }
  const outils = [v, { submit, live: x => send({ t: 'input', rid: v.rid, v: x }), setDraft: f => { draft = f }, isSent: () => sent, onEnd: f => { const c = cleanup; cleanup = () => { c?.(); f() } } }]
  V[v.type]?.(...outils)
  if (v.tag) app.prepend(h(`<div class="tag ${esc(v.tag[0])}">${esc(v.tag[1])}</div>`))
  if (v.joker) { const b = h(`<button class="go joker">${esc(v.joker)}</button>`); b.onclick = () => { if (sent) return; b.disabled = true; navigator.vibrate?.(20); send({ t: 'input', rid: v.rid, v: 'joker' }) }; app.append(b) }
}

const okImg = s => /^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(s || ''), pic = (s, c) => okImg(s) ? `<img class="${c}" src="${s}" alt="">` : ''
const billes = n => `${n} <small>bille${n > 1 ? 's' : ''}</small>`
/** Bandeau de duel : tes billes contre celles de l'adversaire. */
const duel = d => d ? `<div class="duel"><div class="toi"><i>Toi</i><b>${billes(d.moi)}</b></div><span>${d.manche > 6 ? 'Mort subite' : d.manche ? 'Manche ' + d.manche : 'ESSAI'}</span><div><i>${esc(d.nom)}</i><b>${billes(d.lui)}</b></div></div>` : ''
/** Bandeau de marelle : où en est chacun. */
const course = L => L ? `<div class="course">${L.map(x => `<div class="${x.moi ? 'toi' : ''}"><i>${x.moi ? 'Toi' : esc(x.nom)}</i><b>${x.n >= x.F ? '🏆' : x.n}</b></div>`).join('')}</div>` : ''
const V = {
  wait(v) {
    app.innerHTML = `<div class="mid ${v.edit ? 'accueil' : ''}">${pic(v.img, 'big') || `<div class="e">${v.emoji || '📺'}</div>`}<h2>${esc(v.title || 'Regarde la télé')}</h2><p>${esc(v.sub)}</p></div>`
    if (v.edit) { const b = h('<button class="lien">✏️ Mon personnage</button>'); b.onclick = editor; app.firstChild.append(b) }
    if (v.mode) { const b = h(`<div class="mode">${[['tous', '🧟', 'On revient à la vie'], ['elimination', '💀', 'Élimination']].map(([k, e, t]) => `<button data-m="${k}" class="${k === v.mode ? 'on' : ''}"><i>${e}</i>${t}</button>`).join('')}</div>`); for (const x of b.children) x.onclick = () => { for (const y of b.children) y.classList.toggle('on', y === x); navigator.vibrate?.(8); send({ t: 'input', rid: v.rid, v: { mode: x.dataset.m } }) }; app.append(b) }
    if (v.btn) { const b = h(`<button class="go">${esc(v.btn)}</button>`); b.onclick = () => { b.disabled = true; send({ t: 'input', rid: v.rid, v: 1 }) }; app.append(b) }
  },
  tuto(v, { onEnd }) { // les règles en images, une scène après l'autre
    const S = TUTOS[v.k], t0 = Date.now(); let i = -1; app.innerHTML = `<h2>${esc(v.title)}</h2><div class="tutoT"><figure><div></div></figure><p></p><ol>${S.map(() => '<li></li>').join('')}</ol></div>`
    const f = app.querySelector('figure'), p = app.querySelector('.tutoT p'), maj = () => { const k = Math.floor((Date.now() - t0) / 3000) % S.length; if (k === i) return; i = k; f.className = S[k][1]; p.textContent = S[k][0]; app.querySelectorAll('li').forEach((e, j) => e.classList.toggle('on', j === k)) }; maj()
    const iv = setInterval(maj, 150), stop = anime([f.firstChild], v.k, () => i); onEnd(() => { clearInterval(iv); stop() })
  },
  portes(v, { live }) { // choisir un conteneur ; on peut changer tant qu'il n'est pas fermé
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="portes ${v.portes.length < 3 ? 'un' : ''}"></div>`; const dedans = v.portes[v.moi]?.ferme
    v.portes.forEach((x, i) => { const b = h(`<button class="${i === v.moi ? 'moi' : ''} ${x.ferme ? 'plein' : ''}" ${x.ferme || dedans ? 'disabled' : ''}>${x.ferme ? i === v.moi ? 'Sauvé !' : 'Fermé' : 'N° ' + (i + 1)}<b>${x.n} / ${v.k}</b></button>`); b.onpointerdown = () => { live(i); navigator.vibrate?.(15) }; app.lastChild.append(b) })
  },
  result(v) {
    document.body.className = v.ok ? 'ok' : 'ko'; if (v.ok) navigator.vibrate?.([40, 60, 40])
    app.innerHTML = `${duel(v.duel)}${course(v.course)}<div class="mid ${v.duel || v.course ? 'manche' : ''}">${v.cash ? '<div class="cash"><small>Ticket de sortie</small>LIBRE<span></span></div>' : ''}<div class="a">${avatarSVG(me.avatar, { sad: !v.ok })}</div>${v.duel ? `<div class="pts">${v.duel.gain > 0 ? '+' : '−'}${Math.abs(v.duel.gain)}</div>` : ''}${v.rank ? `<div class="pts">${v.rank === 1 ? '1er' : v.rank + 'e'}</div>` : v.pts != null ? `<div class="pts">+${v.pts}</div>` : ''}<h2>${esc(v.text)}</h2>${v.total ? `<p class="total">${esc(v.total)}</p>` : ''}${v.blague ? `<p class="vanne">${esc(v.blague)}</p>` : ''}</div>`
  },
  secret(v, { submit }) { // le rôle n'apparaît que tant qu'on appuie
    app.innerHTML = '<h2>Cache bien ton écran !</h2><button class="gros"><span>🤫</span>Maintiens appuyé pour voir ton rôle</button><button class="go" disabled>J’ai compris</button>'
    const b = app.children[1], ok = app.lastChild; maintien(b, v.secret, () => { ok.disabled = false }); ok.onclick = () => submit(1)
  },
  equipe(v, { submit }) { // choisir exactement k personnes
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="ch two scroll"></div><button class="go" disabled></button>`
    const box = app.children[1], ok = app.lastChild, pris = new Set(), maj = () => { ok.textContent = `Valider (${pris.size}/${v.k})`; ok.disabled = pris.size !== v.k; [...box.children].forEach((b, i) => b.classList.toggle('choisi', pris.has(v.options[i].value))) }
    v.options.forEach(x => { const b = carte(x); b.onclick = () => { pris.has(x.value) ? pris.delete(x.value) : pris.size < v.k && pris.add(x.value); navigator.vibrate?.(8); maj() }; box.append(b) }); ok.onclick = () => submit([...pris]); maj()
  },
  debat(v, { live }) { // montrer quelqu'un du doigt, on peut changer d'avis
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="ch two scroll"></div>`; const box = app.children[1]
    v.options.forEach(x => { const b = carte(x); b.onclick = () => { [...box.children].forEach(e => e.classList.toggle('choisi', e === b)); navigator.vibrate?.(8); live(x.value) }; box.append(b) })
    if (v.stop) { const b = h('<button class="go">Passer au vote</button>'); b.onclick = () => { b.disabled = true; live('stop') }; app.append(b) }
  },
  choice(v, { submit }) {
    const o = v.options, two = v.two || o.length > 6 || o.some(x => x.th) || o.some(x => x.img || x.avatar)
    app.innerHTML = `${duel(v.duel)}${course(v.course)}<h2>${esc(v.q)}</h2>${v.aide ? `<p class="aide">${esc(v.aide)}</p>` : ''}<div class="ch ${v.duel ? 'bil' : ''} ${two && o.length > 1 ? 'two' : ''} ${o.some(x => x.avatar) ? 'gens' : ''} ${o.length > 8 || o.some(x => x.img) ? 'scroll' : ''}"></div>`
    const box = app.lastChild
    o.forEach((x, i) => {
      const b = h(`<button style="background:${x.color || '#fff6e3'}" class="${o.length === 1 ? 'seul' : ''}">${x.letter ? `<b>${esc(x.letter)}</b>` : ''}${x.avatar ? `<span class="a">${avatarSVG(x.avatar)}</span>` : ''}${pic(x.th, 'th')}${x.emoji ? `<span class="em">${esc(x.emoji)}</span>` : ''}${x.label ? `<span class="lib">${/^\d /.test(x.label) ? `<b class="nb">${x.label[0]}</b> ${esc(x.label.slice(2))}` : esc(x.label)}</span>` : ''}${x.billes ? `<span class="tas">${x.billes.map(n => `<span>${'<i></i>'.repeat(n)}</span>`).join('')}</span>` : ''}${x.sous ? `<small>${esc(x.sous)}</small>` : ''}</button>`)
      if (x.img && okImg(x.img)) { const im = new Image(); im.src = x.img; b.prepend(im); b.style.padding = '6px' }
      b.onclick = () => { if (box.classList.contains('pris')) return; box.classList.add('pris'); b.classList.add('moi'); app.querySelector('h2').textContent = v.duel ? `On attend ${v.duel.nom}…` : 'C’est choisi !'; submit(x.value ?? i, true) }
      box.append(b)
    })
  },
  number(v, { submit, setDraft }) {
    let s = ''
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="val"></div><div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0].map(k => `<button>${k}</button>`).join('')}<button style="background:var(--gold)">OK</button></div>`
    const val = app.children[1], draw = () => { val.innerHTML = `${s ? (+s).toLocaleString('fr-FR') : '?'} <small>${esc(v.unit || '')}</small>` }
    app.lastChild.onclick = e => { const k = e.target.textContent; if (e.target.tagName !== 'BUTTON') return; if (k === 'OK') { if (s) submit(+s) } else { s = k === '⌫' ? s.slice(0, -1) : (s + k).replace(/^0+(?=\d)/, '').slice(0, v.max || 7); draw() } }
    setDraft(() => s ? +s : null); draw()
  },
  text(v, { submit, setDraft }) {
    app.innerHTML = `<h2>${esc(v.q)}</h2><textarea maxlength="${v.max || 40}" placeholder="${esc(v.hint || 'Écris ici…')}" enterkeyhint="send"></textarea><button class="go">Envoyer</button>`
    const t = app.children[1], ok = () => { const x = t.value.trim(); if (x) submit(x) }
    app.lastChild.onclick = ok; t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok() } }
    setDraft(() => t.value.trim() || null)
  },
  stop(v, { submit }) {
    app.innerHTML = `<h2>${esc(v.q)}</h2><button class="gros"><span>${v.emoji || '✋'}</span>${esc(v.label || 'STOP !')}</button>`
    app.lastChild.onpointerdown = () => submit(1)
  },
  tap(v, { live, onEnd }) {
    app.innerHTML = `<h2>${esc(v.q)}</h2><button class="gros"><span>${v.emoji || '👆'}</span>${esc(v.label || 'TAPE !')}</button>`
    let n = 0; const b = app.lastChild
    b.onpointerdown = () => { n++; navigator.vibrate?.(8) }
    const iv = setInterval(() => { if (n) { live(n); n = 0 } }, 120); onEnd(() => clearInterval(iv))
  },
  hold(v, { live, onEnd }) {
    app.innerHTML = `<h2>${esc(v.q)}</h2><button class="gros"><span>${v.emoji || '👣'}</span>${esc(v.label || 'RESTE APPUYÉ')}</button>`
    const b = app.lastChild; let on = false
    const set = x => { if (x !== on) { on = x; b.classList.toggle('on', x); live(x ? 1 : 0) } }
    b.onpointerdown = e => { b.setPointerCapture?.(e.pointerId); set(true) }
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => set(false)
    onEnd(() => set(false))
  },
  rythme(v, { live }) { // une frappe = un message, jugée par la télé
    app.innerHTML = `<h2>${esc(v.q)}</h2><button class="gros"><span>${v.emoji || '🪢'}</span>${v.label || 'TIRE !'}</button>`
    app.lastChild.onpointerdown = () => { live(1); navigator.vibrate?.(12) }
  },
  dossard(v, { live, isSent }) { // premier arrivé, premier servi : la télé attribue le numéro
    app.innerHTML = `<h2>${esc(v.q || 'Choisis ton dossard')}</h2><div class="dossards"></div>`
    for (let i = 1; i <= v.n; i++) { const b = h(`<button ${v.libres.includes(i) ? '' : 'disabled'}>${i}</button>`); b.onclick = () => { if (!isSent()) { live(i); navigator.vibrate?.(20) } }; app.lastChild.append(b) }
  },
  biscuit(v, { live, submit, setDraft, onEnd }) { // ouvrir la boîte puis suivre le dessin avec l'aiguille, sans déraper
    app.innerHTML = '<h2>Touche la boîte pour l’ouvrir</h2><div class="boite"><canvas width="480" height="480"></canvas><div class="couv">🍪<b>Quai 13</b></div></div><p class="aide">Suis le trait. L’aiguille est au-dessus de ton doigt.</p>'
    const q = app.children[0], b = app.children[1], cv = b.firstChild, x = cv.getContext('2d'), P = contour(v.forme), n = P.length, fait = new Set(); let k = 0, bout = null, doigt = null, grave = false, fini = false, envoi = ''
    const HAUT = 62, dessine = () => { biscuit(x, P, i => fait.has(i), k); if (!bout) return; const [a, c] = bout; x.lineCap = 'round'; x.strokeStyle = '#0006'; x.lineWidth = 9; x.beginPath(); x.moveTo(a + 4, c + 5); x.lineTo(a + 34, c + HAUT + 5); x.stroke(); x.strokeStyle = '#eef3f8'; x.lineWidth = 7; x.beginPath(); x.moveTo(a, c); x.lineTo(a + 30, c + HAUT); x.stroke(); x.fillStyle = grave ? '#ff3b1f' : '#1b1e25'; x.beginPath(); x.arc(a, c, 7, 0, 7); x.fill() }
    const etat = () => ({ p: fait.size / n, k }), iv = setInterval(() => { const e = JSON.stringify(etat()); if (e !== envoi && !fini) { envoi = e; live(etat()) } }, 300); onEnd(() => clearInterval(iv)); setDraft(etat)
    const fin = () => { fini = true; submit(etat(), true); dessine(); if (k >= 1) { b.classList.add('casse'); navigator.vibrate?.([80, 40, 200]); q.textContent = 'CASSÉ !' } else { navigator.vibrate?.([40, 60, 40]); q.textContent = 'Réussi !' } app.children[2].textContent = 'Regarde la télé' }
    const pose = e => { const r = cv.getBoundingClientRect(), f = 480 / r.width; return [(e.clientX - r.left) * f - 30, (e.clientY - r.top) * f - HAUT] }
    const avance = p => { // on découpe le mouvement en petits pas pour ne rien sauter
      const d0 = Math.hypot(p[0] - bout[0], p[1] - bout[1]), N = Math.max(1, Math.ceil(d0 / 5)), a = bout; for (let s = 1; s <= N && !fini; s++) { bout = [a[0] + (p[0] - a[0]) * s / N, a[1] + (p[1] - a[1]) * s / N]; let m = 1e9; P.forEach((t, i) => { const d = Math.hypot(t[0] - bout[0], t[1] - bout[1]); m = Math.min(m, d); if (d < 13) { grave = true; fait.add(i) } }); if (grave && m > 20) { k = Math.min(1, k + d0 / N * Math.min(3, (m - 14) / 12) / 260); navigator.vibrate?.(6) } if (k >= 1 || fait.size === n) fin() } }
    b.lastChild.onpointerdown = e => { e.preventDefault(); b.classList.add('ouverte'); navigator.vibrate?.(20); q.textContent = 'Découpe le dessin !' }
    cv.onpointerdown = e => { if (fini || doigt != null) return; e.preventDefault(); doigt = e.pointerId; try { cv.setPointerCapture(doigt) } catch {} grave = false; bout = pose(e); avance(bout); dessine() }
    cv.onpointermove = e => { if (fini || e.pointerId !== doigt) return; const L = e.getCoalescedEvents?.() || []; for (const y of L.length ? L : [e]) if (!fini) avance(pose(y)); dessine() }
    cv.onpointerup = cv.onpointercancel = e => { if (e.pointerId !== doigt) return; doigt = null; if (!fini) { bout = null; dessine() } }; dessine()
  },
  sequence(v, { submit, setDraft }) { // reproduire une suite de couleurs
    const s = []
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="seq"></div><div class="cl ${v.keys.length > 4 ? 'tri' : ''}">${v.keys.map(k => `<button style="background:${k.color || '#fff'}">${pic(k.th, 'th') || k.emoji || ''}</button>`).join('')}</div><div class="duo"><button class="go alt">Effacer</button><button class="go" disabled>Valider</button></div>`
    const line = app.children[1], [del, ok] = app.lastChild.children
    const draw = () => { line.innerHTML = Array.from({ length: v.len }, (_, i) => s[i] != null && v.keys[s[i]].th ? pic(v.keys[s[i]].th, 'th') : `<i style="background:${s[i] != null ? v.keys[s[i]].color : '#e4d9ff'}"></i>`).join(''); ok.disabled = s.length < v.len }
    ;[...app.children[2].children].forEach((b, i) => { b.onpointerdown = () => { if (s.length < v.len) { s.push(i); draw() } } })
    del.onclick = () => { s.pop(); draw() }; ok.onclick = () => submit(s); setDraft(() => s.length ? s : null); draw()
  },
  order(v, { submit, setDraft }) { // ranger des éléments : toucher dans l'ordre
    const s = []
    app.innerHTML = `<h2>${esc(v.q)}</h2><div class="ch"></div><div class="duo"><button class="go alt">Annuler</button><button class="go" disabled>Valider</button></div>`
    const box = app.children[1], [del, ok] = app.lastChild.children
    v.items.forEach((x, i) => { const b = h(`<button style="background:var(--cream)"><b></b><span>${esc(x)}</span></button>`); b.onclick = () => { if (!s.includes(i)) { s.push(i); draw() } }; box.append(b) })
    const draw = () => { [...box.children].forEach((b, i) => { const k = s.indexOf(i); b.firstChild.textContent = k < 0 ? '' : k + 1; b.style.background = k < 0 ? 'var(--cream)' : 'var(--gold)' }); ok.disabled = s.length < v.items.length }
    del.onclick = () => { s.pop(); draw() }; ok.onclick = () => submit(s); setDraft(() => s.length === v.items.length ? s : null); draw()
  },
  draw(v, { submit, setDraft }) {
    const C = ['#241a3d', '#e63b2e', '#ff9248', '#ffc93c', '#2fae6b', '#3fa7f5', '#a06cf0', '#ff7eb6', '#8a5a34', '#ffffff']
    app.innerHTML = `<h2>${esc(v.q)}</h2><canvas width="480" height="480"></canvas><div class="enc">${C.map((c, i) => `<button style="background:${c}" aria-label="${i === 9 ? 'Gomme' : 'Couleur ' + (i + 1)}">${i === 9 ? '🧽' : ''}</button>`).join('')}<button>✏️</button><button>↩️</button></div><button class="go">J'ai fini !</button>`
    const cv = app.children[1], g = cv.getContext('2d'), bs = app.children[2].children
    let color = C[0], size = 8, hist = [], last
    g.fillStyle = '#fff'; g.fillRect(0, 0, 480, 480); g.lineCap = g.lineJoin = 'round'
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 480 / r.width, (e.clientY - r.top) * 480 / r.height] }
    const line = p => { g.strokeStyle = color; g.lineWidth = color === '#ffffff' ? size * 3 : size; g.beginPath(); g.moveTo(...last); g.lineTo(p[0] + .01, p[1]); g.stroke(); last = p }
    cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); hist.push(g.getImageData(0, 0, 480, 480)); if (hist.length > 12) hist.shift(); last = pos(e); line(last) }
    cv.onpointermove = e => { if (last) for (const x of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) line(pos(x)) }
    cv.onpointerup = cv.onpointercancel = () => { last = null }
    const sel = i => { color = C[i];[...bs].forEach((b, j) => b.classList.toggle('on', j === i)) }
    C.forEach((_, i) => { bs[i].onclick = () => sel(i) }); sel(0)
    bs[10].onclick = () => { size = { 8: 18, 18: 32, 32: 8 }[size]; bs[10].style.fontSize = { 8: 16, 18: 22, 32: 30 }[size] + 'px' }
    bs[11].onclick = () => { const x = hist.pop(); if (x) g.putImageData(x, 0, 0) }
    const out = () => cv.toDataURL('image/jpeg', .75)
    app.lastChild.onclick = () => submit(out()); setDraft(() => hist.length ? out() : null)
  },
}
app.innerHTML = `<div class="mid"><h2>Quai 13</h2><p>Ça arrive…</p></div>`
ready.catch(e => console.warn(e)).finally(connect)

if (!navigator.onLine) wait('📡', 'Pas d’internet', 'Vérifie ta connexion.'); else wait('⚓', 'Connexion…', 'On cherche ta partie.')
let rate = 0; document.addEventListener('relie', () => { rate = 0 }); document.addEventListener('perdu', e => { if (me || editing) return; rate++; if (e.detail === 'peer-unavailable' || rate > 1) wait('🔎', 'Partie introuvable', e.detail === 'peer-unavailable' ? 'Vérifie le code affiché sur la télé, puis rescanne le QR code.' : 'Mets ton téléphone sur le même wifi que la télé, puis rescanne le QR code.') })
