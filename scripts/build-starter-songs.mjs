// Adds audio previews and covers to scripts/starter-songs.txt.
// Run: node scripts/build-starter-songs.mjs
import { readFile, writeFile } from 'node:fs/promises'

const OUTPUT = new URL('../convex/lib/starterSongs.json', import.meta.url)
const UNWANTED =
  /karaoke|tribute|\blive\b|mix\]|remix|cover|instrumental|re-?recorded|bang?hra|vacation|taylor.s version/i
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const normalize = (text) =>
  text
    .normalize('NFD')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/[^a-z0-9]/g, '')

async function search(term) {
  const params = new URLSearchParams({
    term,
    entity: 'song',
    limit: '25',
    country: 'US',
  })
  for (let attempt = 1; attempt <= 6; attempt++) {
    const response = await fetch(`https://itunes.apple.com/search?${params}`)
    if (response.ok) return (await response.json()).results
    await wait(attempt * 10_000)
  }
  throw new Error(`Search failed for "${term}"`)
}

const previous = JSON.parse(await readFile(OUTPUT, 'utf8').catch(() => '[]'))
const known = new Map(previous.map((song) => [song.artist + song.title, song]))
const lines = (
  await readFile(new URL('starter-songs.txt', import.meta.url), 'utf8')
)
  .trim()
  .split('\n')

const songs = []
for (const line of lines) {
  const [year, artist, title] = line.split('|')
  let song = known.get(artist + title)
  if (!song) {
    const results = (await search(`${artist} ${title}`)).filter(
      (result) =>
        result.previewUrl &&
        normalize(result.artistName).includes(normalize(artist)) &&
        normalize(result.trackName).startsWith(
          normalize(title) || title.toLowerCase(),
        ),
    )
    const match = results.find(
      (result) =>
        !UNWANTED.test(result.trackName) &&
        !UNWANTED.test(result.collectionName ?? ''),
    )
    await wait(1500)
    if (!match) {
      console.warn(`No match: ${line}`)
      continue
    }
    console.log(`${line} -> ${match.trackName} (${match.collectionName})`)
    song = {
      title,
      artist,
      appleMusicId: String(match.trackId),
      previewUrl: match.previewUrl,
      imageUrl: match.artworkUrl100.replace('100x100bb', '300x300bb'),
    }
  }
  songs.push({ ...song, year: Number(year) })
  await writeFile(OUTPUT, `${JSON.stringify(songs, null, 2)}\n`)
}
console.log(`${songs.length} of ${lines.length} songs`)
