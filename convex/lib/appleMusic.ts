import { ActionCache } from '@convex-dev/action-cache'
import { components, internal } from '../_generated/api'
import { parseReleaseYear } from './releaseYear'
import type { ActionCtx } from '../_generated/server'
import type {
  Artwork,
  SearchResponse,
  Song,
  SongRelationship,
} from '../../src/generated/apple-music'

const CATALOG_URL = 'https://api.music.apple.com/v1/catalog/us'
const ARTWORK_SIZE = '300'

// A token is valid for 14 days. The cache renews it after 7 days.
const tokenCache = new ActionCache(components.actionCache, {
  action: internal.appleMusic.generateDeveloperTokenInternal,
  name: 'apple-music-token-v1',
  ttl: 1000 * 60 * 60 * 24 * 7,
})

async function fetchCatalog<T>(
  ctx: ActionCtx,
  path: string,
  params: Record<string, string>,
): Promise<T> {
  const token = await tokenCache.fetch(ctx, {})
  const response = await fetch(
    `${CATALOG_URL}/${path}?${new URLSearchParams(params)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  )
  if (!response.ok) {
    throw new Error(
      `Apple Music API error: ${response.status} ${response.statusText} - ${await response.text()}`,
    )
  }
  return response.json()
}

function getArtworkUrl(artwork?: Artwork) {
  return artwork?.url.replace('{w}', ARTWORK_SIZE).replace('{h}', ARTWORK_SIZE)
}

function toCatalogSong({ id, attributes }: Song) {
  return {
    appleMusicId: id,
    title: attributes.name,
    artistName: attributes.artistName,
    releaseYear: parseReleaseYear(attributes.releaseDate),
    previewUrl: attributes.previews[0]?.url,
    artworkUrl: getArtworkUrl(attributes.artwork),
    isrc: attributes.isrc,
  }
}

export type CatalogSong = ReturnType<typeof toCatalogSong>

export async function findSongByIsrc(
  ctx: ActionCtx,
  isrc: string,
): Promise<CatalogSong | undefined> {
  const { data } = await fetchCatalog<SongRelationship>(ctx, 'songs', {
    'filter[isrc]': isrc,
  })
  return (data as Array<Song>).map(toCatalogSong).at(0)
}

export async function searchSongs(
  ctx: ActionCtx,
  term: string,
): Promise<Array<CatalogSong>> {
  const { results } = await fetchCatalog<SearchResponse>(ctx, 'search', {
    term,
    types: 'songs',
    limit: '5',
  })
  return ((results.songs?.data ?? []) as Array<Song>).map(toCatalogSong)
}
