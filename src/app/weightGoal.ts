import { getSetting, setSetting } from '../data/db'
import { addDays } from '../domain/dates'
import { checkWeightGoal } from '../domain/nutrition'
import { getNutritionConfig, NUTRITION_KEY } from './nutrition'

export const GOAL_START_KEY = 'body.goalStart'

export interface GoalStart {
  date: string
  kg: number
}

/** « Perdre 5 kg en 2 mois » : règle l'objectif nutrition (déficit léger) et garde le point de départ. */
export async function startFiveKilos(currentKg: number, today: string, heightCm?: number) {
  const cfg = await getNutritionConfig()
  await setSetting(NUTRITION_KEY, { ...cfg, goal: 'perte', targetWeightKg: currentKg - 5, targetDate: addDays(today, 61) })
  await setSetting(GOAL_START_KEY, { date: today, kg: currentKg })
  return heightCm ? checkWeightGoal(currentKg, currentKg - 5, 9, heightCm).messages : []
}

export async function weightGoal() {
  const [cfg, start] = await Promise.all([getNutritionConfig(), getSetting<GoalStart>(GOAL_START_KEY)])
  return cfg.goal === 'perte' && cfg.targetWeightKg && start ? { start, target: cfg.targetWeightKg, date: cfg.targetDate } : null
}
