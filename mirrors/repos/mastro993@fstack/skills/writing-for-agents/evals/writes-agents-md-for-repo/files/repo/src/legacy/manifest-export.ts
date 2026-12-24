export function manifestLine(berth: string, vessel: string, tons: number): string {
  return [berth.padEnd(6), vessel.padEnd(30), String(tons).padStart(8, '0')].join('|')
}
