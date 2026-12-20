import { Cron } from 'croner'

/** Vrai si l'expression est un cron valide (5 ou 6 champs) */
export function isValidCron(value: string): boolean {
  try {
    new Cron(value, { paused: true })
    return true
  } catch {
    return false
  }
}

/** Prochaines dates d'exécution (ISO) d'une expression cron valide */
export function nextRuns(expression: string, count = 3): string[] {
  const job = new Cron(expression, { paused: true })
  return job.nextRuns(count).map(date => date.toISOString())
}

const DAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

/**
 * Traduit en français les expressions à 5 champs les plus courantes, ex. « Tous les jours à 02:00 ».
 * Renvoie null pour toute autre forme : mieux vaut l'expression brute qu'une traduction approximative.
 */
export function describeCron(expression: string): string | null {
  const fields = expression.trim().split(/\s+/)
  if (fields.length !== 5) return null
  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields as [string, string, string, string, string]
  if (month !== '*') return null

  const isNumber = (value: string) => /^\d+$/.test(value)
  const everyDay = dayOfMonth === '*' && dayOfWeek === '*'

  if (everyDay && hour === '*') {
    if (minute === '*') return 'Toutes les minutes'
    if (isNumber(minute)) return `Toutes les heures${Number(minute) ? `, à la minute ${Number(minute)}` : ''}`
    // Un pas qui ne divise pas 60 donne des intervalles irréguliers : non traduit
    const step = Number(/^\*\/(\d+)$/.exec(minute)?.[1])
    return step > 1 && step < 60 && 60 % step === 0 ? `Toutes les ${step} minutes` : null
  }
  if (!isNumber(minute)) return null
  if (everyDay && hour.startsWith('*/')) {
    const step = Number(/^\*\/(\d+)$/.exec(hour)?.[1])
    if (!(step > 1 && step < 24 && 24 % step === 0)) return null
    return `Toutes les ${step} heures${Number(minute) ? `, à la minute ${Number(minute)}` : ''}`
  }
  if (!isNumber(hour)) return null

  const time = `à ${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`
  if (everyDay) return `Tous les jours ${time}`
  if (dayOfWeek === '*') {
    return isNumber(dayOfMonth) ? `Le ${Number(dayOfMonth) === 1 ? '1er' : Number(dayOfMonth)} du mois ${time}` : null
  }
  if (dayOfMonth !== '*') return null
  if (dayOfWeek === '1-5') return `Du lundi au vendredi ${time}`
  if (!/^[0-7](,[0-7])*$/.test(dayOfWeek)) return null
  // 0 et 7 désignent tous deux le dimanche ; semaine affichée à partir du lundi
  const days = [...new Set(dayOfWeek.split(',').map(d => Number(d) || 7))].sort((a, b) => a - b).map(d => DAY_NAMES[d % 7]!)
  const last = days.pop()!
  return `Chaque ${days.length ? `${days.join(', ')} et ` : ''}${last} ${time}`
}
