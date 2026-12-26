/** Ready-made music, so a host can play without a playlist or an account. */
export const STARTER_PACKS = [
  {
    id: 'party',
    name: 'Party Mix',
    description: 'Seven decades of hits',
    from: 1950,
    to: 2029,
  },
  {
    id: 'oldies',
    name: 'Golden Oldies',
    description: "Rock 'n' roll to disco",
    from: 1950,
    to: 1979,
  },
  {
    id: 'retro',
    name: 'Mixtape',
    description: 'All 80s, all 90s',
    from: 1980,
    to: 1999,
  },
  {
    id: 'modern',
    name: 'Now Playing',
    description: '2000 until today',
    from: 2000,
    to: 2029,
  },
] as const

export type StarterPackId = (typeof STARTER_PACKS)[number]['id']
