const UNKNOWN_RELEASE_YEAR = 2000

/** Read the year from "YYYY", "YYYY-MM" or "YYYY-MM-DD". */
export function parseReleaseYear(releaseDate = ''): number {
  const year = parseInt(releaseDate.slice(0, 4), 10)
  return Number.isNaN(year) ? UNKNOWN_RELEASE_YEAR : year
}
