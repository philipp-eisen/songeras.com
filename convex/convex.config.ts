import actionCache from '@convex-dev/action-cache/convex.config'
import betterAuth from '@convex-dev/better-auth/convex.config'
import { defineApp } from 'convex/server'
import { v } from 'convex/values'

const app = defineApp({
  env: {
    SITE_URL: v.string(),
    GOOGLE_CLIENT_ID: v.string(),
    GOOGLE_CLIENT_SECRET: v.string(),
    SPOTIFY_CLIENT_ID: v.string(),
    SPOTIFY_CLIENT_SECRET: v.string(),
    APPLE_TEAM_ID: v.string(),
    APPLE_KEY_ID: v.string(),
    APPLE_PRIVATE_KEY: v.string(),
  },
})
app.use(betterAuth)
app.use(actionCache)

export default app
