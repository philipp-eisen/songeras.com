/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as appleMusic from "../appleMusic.js";
import type * as auth from "../auth.js";
import type * as games from "../games.js";
import type * as guests from "../guests.js";
import type * as http from "../http.js";
import type * as lib_appleMusic from "../lib/appleMusic.js";
import type * as lib_gameAccess from "../lib/gameAccess.js";
import type * as lib_gameCards from "../lib/gameCards.js";
import type * as lib_gameResponse from "../lib/gameResponse.js";
import type * as lib_playlistTracks from "../lib/playlistTracks.js";
import type * as lib_releaseYear from "../lib/releaseYear.js";
import type * as lib_rounds from "../lib/rounds.js";
import type * as lib_starterPacks from "../lib/starterPacks.js";
import type * as lib_validators from "../lib/validators.js";
import type * as playlistImport from "../playlistImport.js";
import type * as playlistImportInternal from "../playlistImportInternal.js";
import type * as playlists from "../playlists.js";
import type * as spotify from "../spotify.js";
import type * as spotifyInternal from "../spotifyInternal.js";
import type * as timelines from "../timelines.js";
import type * as turns from "../turns.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  appleMusic: typeof appleMusic;
  auth: typeof auth;
  games: typeof games;
  guests: typeof guests;
  http: typeof http;
  "lib/appleMusic": typeof lib_appleMusic;
  "lib/gameAccess": typeof lib_gameAccess;
  "lib/gameCards": typeof lib_gameCards;
  "lib/gameResponse": typeof lib_gameResponse;
  "lib/playlistTracks": typeof lib_playlistTracks;
  "lib/releaseYear": typeof lib_releaseYear;
  "lib/rounds": typeof lib_rounds;
  "lib/starterPacks": typeof lib_starterPacks;
  "lib/validators": typeof lib_validators;
  playlistImport: typeof playlistImport;
  playlistImportInternal: typeof playlistImportInternal;
  playlists: typeof playlists;
  spotify: typeof spotify;
  spotifyInternal: typeof spotifyInternal;
  timelines: typeof timelines;
  turns: typeof turns;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
  actionCache: import("@convex-dev/action-cache/_generated/component.js").ComponentApi<"actionCache">;
};
