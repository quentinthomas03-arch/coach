/** « JE FAIS QUOI ? » : selon le temps, l'énergie et le lieu, une seule proposition claire. */
export type Minutes = 5 | 12 | 20 | 30
export type Energy = 'plat' | 'normal' | 'forme'
export type Place = 'maison' | 'bureau' | 'hotel'

export interface Pick {
  title: string
  why: string
  /** Destination dans l'appli ; « express » lance le renfo de 12 min. */
  to: string
}

const routine = (id: string, title: string, why: string): Pick => ({ title, why, to: `/routine/${id}` })
const circuit = (id: string, level: 'doux' | 'normal', title: string, why: string): Pick => ({ title, why, to: `/circuits?c=${id}&n=${level}` })

export function quickPick(minutes: Minutes, energy: Energy, place: Place): Pick {
  if (place === 'bureau') return routine('bureau', 'Pause bureau (5 min)', 'Debout, sans te changer ni transpirer.')
  const hotel = place === 'hotel'
  if (minutes === 5) return energy === 'plat' ? routine('soir', 'Détente du soir', 'Doux, pour relâcher.') : routine('reveil', 'Réveil articulaire', 'Cinq minutes pour te remettre en route.')
  if (energy === 'plat') return routine('dos', 'Dos et nuque', 'Peu d’énergie : on bouge sans forcer, ça compte quand même.')
  const level = energy === 'forme' ? 'normal' : 'doux'
  if (minutes === 12)
    return hotel
      ? circuit('chambre-flash', level, 'Chambre : dix minutes', 'Sans saut, dans deux mètres carrés.')
      : energy === 'forme'
        ? circuit('express', level, 'Dix minutes chrono', 'Court et dense, avec un record à battre.')
        : { title: 'Renfo 12 min', why: 'Le renfo qui protège tes genoux et tes tendons.', to: 'express' }
  if (minutes === 20)
    return hotel
      ? circuit('chambre-complet', level, 'Chambre : corps complet', 'Environ 20 min, sans bruit pour les voisins.')
      : circuit(energy === 'forme' ? 'brule' : 'reveil', level, energy === 'forme' ? 'Brûle-graisse' : 'Réveil', 'De quoi transpirer sans te cramer.')
  return { title: 'Séance à la carte', why: 'Tu as le temps : le coach compose à ton niveau.', to: '/carte' }
}
