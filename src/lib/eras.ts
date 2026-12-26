const FIRST_ERA = 1950
const LAST_ERA = 2020

/** Get the color of the decade of a year. */
export function getEraColor(year: number): string {
  const decade = Math.floor(year / 10) * 10
  const era = Math.min(LAST_ERA, Math.max(FIRST_ERA, decade)) % 100
  return `var(--era-${String(era).padStart(2, '0')})`
}
