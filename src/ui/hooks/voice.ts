import { useEffect, useState } from 'react'

/**
 * COACH VOCAL (synthèse vocale du téléphone, hors ligne), bips et écran allumé.
 * Sur iPhone, la voix et le chrono s'arrêtent si l'écran est verrouillé : on le garde allumé.
 */
const KEY = 'coach.voice'

const readOn = () => {
  try {
    return localStorage.getItem(KEY) !== 'off'
  } catch {
    return true
  }
}

export function say(text: string) {
  if (!readOn() || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'fr-FR'
  u.rate = 1.05
  window.speechSynthesis.speak(u)
}

let audio: AudioContext | null = null
export function beep(freq = 880, ms = 160) {
  try {
    audio ??= new AudioContext()
    const o = audio.createOscillator()
    const g = audio.createGain()
    o.frequency.value = freq
    g.gain.value = 0.3
    o.connect(g)
    g.connect(audio.destination)
    o.start()
    o.stop(audio.currentTime + ms / 1000)
  } catch {
    /* son indisponible */
  }
}

export function useVoiceToggle(): [boolean, () => void] {
  const [on, setOn] = useState(readOn)
  const toggle = () => {
    const next = !on
    try {
      localStorage.setItem(KEY, next ? 'on' : 'off')
    } catch {
      /* préférence non mémorisée */
    }
    if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel()
    setOn(next)
  }
  return [on, toggle]
}

export function useWakeLock() {
  useEffect(() => {
    type Lock = { release: () => Promise<void> }
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<Lock> } }
    let lock: Lock | undefined
    const ask = () => {
      if (document.visibilityState === 'visible') nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => undefined)
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      document.removeEventListener('visibilitychange', ask)
      lock?.release().catch(() => undefined)
    }
  }, [])
}

/** Secondes écoulées depuis `since`, calculées sur l'horloge (pas de dérive). */
export function useElapsed(since: number | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (since == null) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [since])
  return since == null ? 0 : Math.max(0, Math.floor((now - since) / 1000))
}
