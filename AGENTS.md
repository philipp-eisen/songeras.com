# AGENTS.md

These rules apply to every agent that works in this repository.

Songeras is a multiplayer music game. Players place songs in release-year order. The frontend is TanStack Start on Cloudflare Workers. The backend is Convex with Better Auth.

## Merge to main

The owner gives all agents permission to merge their own pull requests. Do not ask first, and do not leave a finished PR open.

1. Make a branch from `origin/main`. Do not push commits directly to `main`.
2. Open a PR. Use a Conventional Commits title, such as `fix: keep the reveal animation`.
3. Squash-merge the PR into `main` as soon as it is ready.
4. Check that the production deploy of the merge commit succeeds. If it fails, fix it or revert the merge immediately.

A PR is ready when all of these are true:

- The `checks` and `Workers Builds: songeras` checks pass on the latest commit.
- Each review comment has a fix or an answer. If a review bot hits its rate limit, do not wait for it.
- You ran the changed behavior, not only the type checker.

**A merge to `main` deploys to production.** Cloudflare runs `scripts/build.sh`, which deploys Convex and then the frontend. Stop and ask the owner before you merge a change that deletes or rewrites production data, or that needs a manual step such as a new environment variable. This permission covers your own PRs only. It does not cover force-pushes to `main` or PRs from other people.

## Commands

| Command             | Purpose                                                |
| ------------------- | ------------------------------------------------------ |
| `pnpm dev`          | Start the Convex backend and the Vite dev server       |
| `pnpm dev:web`      | Start the Vite dev server only                         |
| `pnpm typecheck`    | Check types in the app and in `convex/`                |
| `pnpm lint`         | Run ESLint. Warnings fail                              |
| `pnpm format:check` | Check formatting                                       |
| `pnpm knip`         | Find unused files, exports and packages                |
| `pnpm test`         | Run all tests. They need no credentials and no backend |
| `pnpm build`        | Build and check types. This does not deploy            |
| `pnpm check`        | Fix format and lint problems, then run Knip            |

CI runs format, lint, Knip, tests and build. Run them before you push. They do not depend on each other, so run them in parallel.

`CONVEX_AGENT_MODE=anonymous npx convex dev` runs a local backend without a Convex login. Wait for "Convex functions ready!" before you test against it. If the type check fails, the old functions keep running.

## Code map

- `src/routes/` has the screens: `/` (title) → `/new` (setup) → `/play/$joinCode` (join, lobby, table, results). `/playlists` has the imported music.
- `src/components/` has the UI, grouped by `home`, `music` and `play`.
- `src/components/ui/` has the base components on Base UI. Add a component only when you use it.
- `src/hooks/` and `src/lib/` have shared frontend code. `src/lib/convex-queries.ts` has the query options.
- `src/lib/turn.ts` decides what the current user can do, the round result and the guide text. It has no React code.
- `shared/starter-packs.ts` has the music packs that need no account. The README tells how to change their songs.
- `convex/*.ts` has the API. `convex/lib/` has the shared backend helpers.
- `shared/game-rules.ts` has the rules that both sides use. Do not copy a rule into the frontend or the backend.
- `tests/convex/` tests the backend with `convex-test`. The other tests cover rules, hooks and components.

## Game state

A game moves through `lobby` → `awaitingPlacement` → `awaitingReveal` → `revealed`. From `revealed` it goes to the next round or to `finished`.

- `convex/lib/gameAccess.ts` checks who can act. `convex/lib/rounds.ts` starts rounds, moves cards and ends the game.
- `gameCards` keeps a copy of the song data, so a playlist change does not break a running game.
- `deckRemaining` does not count the card in play. An active player can still have a card to place when it is 0.

## Frontend rules

- Keep server state in React Query. Convex updates it in real time.
- In a game, add new rules for "who can do what" to `getTurn()`, not to components. Run turn mutations with `useRound()`. It holds the pending state, the error and the chosen gap of the current round.
- A timeline with `n` cards has the gaps `0` to `n`. Placements, bets and drops all use the same gap index.
- Outside a game, use `useAsyncAction()` for pending and error state, and show the error with `ErrorText`.
- A visitor can open every screen without a session, except `/playlists/$playlistId`, which uses `requireAuth`. Before a mutation, call `ensureSignedIn()`, which makes a guest account. In a loader, send user queries only if `context.isAuthenticated`, or they wait forever. Use `useCurrentUser()` for the user and the guest state.
- For a link that looks like a button, use `<Link className={buttonVariants()}>`.
- The game must look like a toy, not like a business app. Use the theme colors in `src/styles.css`, the `font-display` font for titles and buttons, and one large red button (`primary`) for the next step. Gold (`gold`) is for coins and prizes.
- Tell the player what to do in one short sentence. The UI says "coins". The backend says "tokens".
- Keep components small, and one topic for each file.

## Backend rules

- Every function has `args` and `returns` validators.
- Use `query`, `mutation` and `action` only for the public API. Use the `internal` variants for all other functions.
- Read with an index, not with `.filter()`. Name an index after all its fields, such as `by_gameId_and_seatIndex`. Do not add an index that is a prefix of another index.
- Declare environment variables in `convex/convex.config.ts`. Read them with `env` from `./_generated/server`.
- Use `Id<'table'>` and `Doc<'table'>`, not `string`.
- Actions cannot use `ctx.db`. Call as few queries and mutations as possible from an action.
- The documentation for the installed Convex version is in `node_modules/convex/docs/`. It is more reliable than your memory.

ESLint checks many of these rules, the Phosphor icon rules and exhaustive `switch` statements. Fix the cause of a lint error. Do not disable the rule. If a review finds the same mistake twice, add a lint rule for it.

## Dependencies

- Keep packages on the latest version. pnpm refuses versions that are less than one day old. Do not bypass this check.
- `typescript` is an alias for the TypeScript 6 API, which ESLint needs. `tsc` comes from `@typescript/native`, which is TypeScript 7.
- `@cloudflare/vite-plugin` stays on version 1. Version 2 needs a new config file and a new deploy command in the Cloudflare dashboard.
