import type { Modifier } from '@dnd-kit/core'

export function promoteCity(ids: string[], id: string) {
  if (!ids.includes(id)) return ids
  return [id, ...ids.filter((cityId) => cityId !== id)]
}

export const restrictToVerticalAxis: Modifier = ({ transform }) => ({ ...transform, x: 0 })

export function moveCityInOrder(ids: string[], id: string, direction: -1 | 1) {
  const index = ids.indexOf(id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= ids.length) return ids
  const next = [...ids]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  return next
}
