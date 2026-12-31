export const h = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }
// (l'espace devant ? ! : ; ne passe jamais à la ligne)
export const esc = s => String(s ?? '').replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const rnd = (a, b) => a + Math.random() * (b - a)
export const int = (a, b) => Math.floor(rnd(a, b + 1))
export const pick = a => a[Math.floor(Math.random() * a.length)]
export const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = int(0, i); [a[i], a[j]] = [a[j], a[i]] } return a }
export const sample = (a, n) => shuffle(a).slice(0, n)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const range = n => [...Array(n).keys()]
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export const OPT = ['#F2545B', '#3FA7F5', '#FFC93C', '#3CCB7F', '#B58BFF', '#FF9248', '#FF8FC0', '#4FD5CC']
export const fmt = n => n.toLocaleString('fr-FR')
/** Tire n questions d'une banque sans reprendre celles déjà vues (mémorisé dans le navigateur de la télé). */
export function fresh(bank, list, n) {
  const key = 'vu:' + bank
  let seen = []; try { seen = JSON.parse(localStorage[key] || '[]') } catch {}
  let left = range(list.length).filter(i => !seen.includes(i))
  if (left.length < n) { seen = []; left = range(list.length) }
  const got = sample(left, n)
  localStorage[key] = JSON.stringify([...seen, ...got])
  return got.map(i => list[i])
}
/** Anime un élément ; renvoie une promesse. */
export const anim = (el, frames, o = {}) => {
  if (!el) return Promise.resolve()
  const a = el.animate(frames, { duration: 500, easing: 'ease-in-out', fill: 'forwards', ...(typeof o === 'number' ? { duration: o } : o) })
  return a.finished.catch(() => {})
}
