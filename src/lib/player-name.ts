const STORAGE_KEY = 'player-name'

/** The name that this player used before. Call this only in the browser. */
export const getSavedName = () => localStorage.getItem(STORAGE_KEY) ?? ''

export const saveName = (name: string) =>
  localStorage.setItem(STORAGE_KEY, name.trim())
