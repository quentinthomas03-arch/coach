/** Bilan : ce qui a progressé, ce qui change ensuite, et un seul conseil. */
export interface WeekTotals {
  minutes: number
  sessions: number
  runEffort?: number
  sleepH?: number
}

export function progressLines(now: WeekTotals, prev: WeekTotals): string[] {
  const out: string[] = []
  if (now.sessions > prev.sessions) out.push(`${now.sessions - prev.sessions} séance(s) de plus que la semaine d’avant.`)
  if (now.minutes > prev.minutes) out.push(`${now.minutes - prev.minutes} min de sport en plus.`)
  if (now.runEffort != null && prev.runEffort != null && now.runEffort < prev.runEffort - 0.4 && now.minutes >= prev.minutes) out.push('La course te paraît plus facile à volume égal ou supérieur.')
  if (now.sleepH != null && prev.sleepH != null && now.sleepH > prev.sleepH + 0.3) out.push('Tu dors un peu plus.')
  if (!out.length) out.push(now.sessions ? 'Tu as tenu le rythme : en reprise, c’est déjà progresser.' : 'Pas encore de séance à comparer.')
  return out
}

export function changeLine(doneMin: number, nextMin: number): string {
  if (!nextMin) return 'Rien de programmé la semaine prochaine : règle tes dispos.'
  if (!doneMin) return `La semaine prochaine : ${nextMin} min au programme.`
  const d = nextMin - doneMin
  if (Math.abs(d) < doneMin * 0.07) return `La semaine prochaine reste stable : ${nextMin} min.`
  return d > 0 ? `La semaine prochaine monte : ${nextMin} min (+${d}).` : `La semaine prochaine allège : ${nextMin} min (${d}).`
}
