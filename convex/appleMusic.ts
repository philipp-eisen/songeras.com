'use node'

import jwt from 'jsonwebtoken'
import { v } from 'convex/values'
import { env, internalAction } from './_generated/server'

/** Sign an Apple Music developer token. Read it through the cache in `lib/appleMusic`. */
export const generateDeveloperTokenInternal = internalAction({
  args: {},
  returns: v.string(),
  handler: () =>
    Promise.resolve(
      jwt.sign({}, env.APPLE_PRIVATE_KEY, {
        algorithm: 'ES256',
        expiresIn: '14d',
        issuer: env.APPLE_TEAM_ID,
        keyid: env.APPLE_KEY_ID,
      }),
    ),
})
