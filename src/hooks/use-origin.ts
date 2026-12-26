import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** The origin of this page. It is empty on the server. */
export const useOrigin = () =>
  useSyncExternalStore(
    subscribe,
    () => window.location.origin,
    () => '',
  )
