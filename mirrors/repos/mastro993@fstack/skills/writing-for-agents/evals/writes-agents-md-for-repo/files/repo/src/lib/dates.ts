export function berthDay(arrival: Date): string {
  return `${arrival.getFullYear()}-${arrival.getMonth() + 1}-${arrival.getDate()}`
}
