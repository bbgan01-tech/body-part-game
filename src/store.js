import { create } from 'zustand'
import { PARTS, BY_ID } from './data/parts'

const ids = PARTS.map((p) => p.id)
const shuffle = (arr) => {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const PRAISE = ['Great!', 'Awesome!', 'Well done!', 'Super!', 'Excellent!', 'Good job!']
const pick = (a) => a[(Math.random() * a.length) | 0]

/* ---------- เสียง ---------- */
export function say(text, cancel = false) {
  if (!useGame.getState().sound || !('speechSynthesis' in window)) return
  if (cancel) speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'; u.rate = 0.85; u.pitch = 1.2
  speechSynthesis.speak(u)
}

let actx
export function sfx(type) {
  if (!useGame.getState().sound) return
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)()
    const notes = { good: [660, 880, 1175], bad: [300, 220], win: [523, 659, 784, 1047, 1319], pick: [720] }[type]
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain()
      o.type = type === 'bad' ? 'square' : 'triangle'
      o.frequency.value = f
      const t = actx.currentTime + i * 0.09, vol = type === 'bad' ? 0.05 : 0.16
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.25)
    })
  } catch { /* ignore */ }
}

let timers = []
const later = (fn, ms) => timers.push(setTimeout(fn, ms))
const clearTimers = () => { timers.forEach(clearTimeout); timers = [] }

/* ---------- สถานะเกม ---------- */
export const useGame = create((set, get) => ({
  phase: 'intro', order: ids, trayOrder: ids, idx: 0, placed: {},
  score: 0, streak: 0, mistakes: 0, t0: 0, tEnd: 0, hint: null, toast: null,
  listen: false, learn: false, sound: true,

  start() {
    clearTimers(); window.speechSynthesis?.cancel()
    set({ phase: 'play', order: shuffle(ids), trayOrder: shuffle(ids), idx: 0, placed: {},
      score: 0, streak: 0, mistakes: 0, t0: Date.now(), tEnd: 0, hint: null, toast: null })
    later(() => get().announce(), 400)
  },
  currentId() { const s = get(); return s.order[s.idx] },
  announce() { const id = get().currentId(); if (id && get().phase === 'play') say(`Find the ${BY_ID[id].word}.`) },
  showToast(msg, type = 'info') { set({ toast: { msg, type, id: Math.random() } }) },

  // zone: 'spot' = ตรงตำแหน่ง, 'body' = บนตัวแต่ผิดที่, 'away' = นอกตัวละคร
  drop(id, zone) {
    const s = get()
    if (s.phase !== 'play' || zone === 'away') return false
    const cur = s.order[s.idx], p = BY_ID[id]
    if (id !== cur) {
      sfx('bad'); set({ mistakes: s.mistakes + 1, streak: 0 })
      get().showToast(`Oops! นี่คือ "${p.word}" (${p.th}) 🙈`, 'bad')
      say(`That's the ${p.word}.`, true)
      return false
    }
    if (zone !== 'spot') {
      sfx('bad'); set({ mistakes: s.mistakes + 1 })
      get().showToast('ชิ้นถูกแล้ว! วางให้ตรงตำแหน่งอีกนิดนะ 😉', 'bad')
      return false
    }
    const streak = s.streak + 1, gain = 10 + (streak - 1) * 2, idx = s.idx + 1
    set({ placed: { ...s.placed, [id]: true }, idx, streak, score: s.score + gain, hint: null })
    sfx('good'); get().showToast(`✅ ${p.word} = ${p.th}   +${gain}`, 'good')
    say(`${p.word}! ${pick(PRAISE)}`, true)
    if (idx >= ids.length) later(() => get().win(), 900)
    else later(() => get().announce(), 1400)
    return true
  },

  hintMe() {
    const s = get(); if (s.phase !== 'play') return
    const id = get().currentId()
    set({ hint: id, score: Math.max(0, s.score - 3), streak: 0 })
    say(BY_ID[id].word, true)
    later(() => { if (get().hint === id) set({ hint: null }) }, 2600)
  },

  win() { set({ phase: 'win', tEnd: Date.now() }); sfx('win'); say('Hooray! You built the whole body!') },

  toggle(key) {
    const v = !get()[key]; set({ [key]: v })
    if (key === 'sound' && !v) window.speechSynthesis?.cancel()
    if (key === 'listen') get().announce()
  },
}))