export function dayKey(date: Date, rolloverHour: number): string {
  const shifted = new Date(date.getTime())
  shifted.setHours(shifted.getHours() - rolloverHour)
  const y = shifted.getFullYear()
  const m = String(shifted.getMonth() + 1).padStart(2, '0')
  const d = String(shifted.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}
