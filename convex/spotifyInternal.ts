import { v } from 'convex/values'
import { internalMutation } from './_generated/server'
import { playlistImportValidator, savePlaylist } from './lib/playlistTracks'

export const upsertPlaylistWithTracks = internalMutation({
  args: playlistImportValidator.fields,
  returns: v.id('playlists'),
  handler: savePlaylist,
})
