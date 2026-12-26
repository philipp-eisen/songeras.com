import { convexBetterAuthReactStart } from '@convex-dev/better-auth/react-start'

const convexUrl = import.meta.env.VITE_CONVEX_URL

if (!convexUrl) {
  throw new Error('Missing required environment variable: VITE_CONVEX_URL')
}

// Cloud deployments serve HTTP actions from the matching `.convex.site` host.
// A local backend uses a separate port, which only VITE_CONVEX_SITE_URL knows.
const convexSiteUrl =
  import.meta.env.VITE_CONVEX_SITE_URL ??
  convexUrl.replace('.convex.cloud', '.convex.site')

export const { handler, getToken } = convexBetterAuthReactStart({
  convexUrl,
  convexSiteUrl,
})
