/** LE CONSEIL DU JOUR : un seul, le plus utile, avec sa raison et une action. */
export interface AdviceInput {
  painLevel?: number
  sleepLastNight?: number
  drankYesterday?: boolean
  /** Jours depuis l'arrêt du tabac (0 = jour J). */
  smokeFreeDays?: number
  /** Dernières notes « Intensité » des sorties (0-100), la plus récente d'abord. */
  intensity: number[]
  daysSinceStrength?: number
  daysSinceSession?: number
  /** Gain d'allure à cardio égal (s/km, positif = progrès). */
  paceGain?: number
}

export interface Advice {
  title: string
  why: string
  to: string
  action: string
}

export function dailyAdvice(i: AdviceInput): Advice {
  if ((i.painLevel ?? 0) >= 2) return { title: 'Aujourd’hui, on ménage', why: 'Tu as signalé une douleur. Pas de course ni de saut ; si elle dure, vois un médecin ou un kiné.', to: '/routine/soir', action: 'Détente douce' }
  if (i.smokeFreeDays != null && i.smokeFreeDays <= 7) return { title: 'Bouge quand l’envie monte', why: `Première semaine sans tabac (jour ${i.smokeFreeDays + 1}) : cinq minutes de mouvement aident à laisser passer une envie.`, to: '/routine/reveil', action: 'Bouger 5 min' }
  if (i.sleepLastNight != null && i.sleepLastNight < 6) return { title: 'Reste facile', why: `Nuit courte (${String(Math.round(i.sleepLastNight * 10) / 10).replace('.', ',')} h) : garde les efforts durs pour un meilleur jour et couche-toi tôt ce soir.`, to: '/maintenant', action: 'Choisir léger' }
  if (i.drankYesterday) return { title: 'De l’eau avant tout', why: 'Tu as bu hier soir : hydrate-toi et reste sur une intensité facile.', to: '/nutrition', action: 'Noter mon eau' }
  if (i.intensity.length >= 2 && i.intensity[0] < 60 && i.intensity[1] < 60) return { title: 'Suis l’allure demandée', why: 'Tes deux dernières sorties sont sorties de la cible. Fais-toi guider étape par étape à la prochaine.', to: '/aujourdhui', action: 'Voir ma séance' }
  if (i.daysSinceSession != null && i.daysSinceSession >= 5) return { title: 'Une petite séance suffit', why: `${i.daysSinceSession} jours sans séance : la régularité compte plus que la durée.`, to: '/maintenant', action: 'Je fais quoi ?' }
  if (i.daysSinceStrength == null || i.daysSinceStrength >= 7) return { title: 'Un peu de renfo', why: 'Aucun renfo depuis une semaine : c’est lui qui protège genoux et tendons à la reprise.', to: '/circuits', action: 'Choisir un circuit' }
  if ((i.paceGain ?? 0) >= 5) return { title: 'Ça progresse', why: `À cardio égal, tu vas ${i.paceGain} s/km plus vite qu’au début. Garde le même rythme, sans en rajouter.`, to: '/suivi', action: 'Voir mes progrès' }
  return { title: 'Continue comme ça', why: 'Rien à corriger : fais la séance prévue et soigne ton sommeil.', to: '/aujourdhui', action: 'Ma séance' }
}
