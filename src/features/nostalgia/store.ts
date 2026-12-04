export const NOSTALGIA_KEY = 'sinemaarsivi:nostalgia'
export const NOSTALGIA_ATTR = 'data-nostalgia'

export type NostalgiaEnv = {
  root: HTMLElement
  storage: () => Storage | null
}

function browserEnv(): NostalgiaEnv {
  return { root: document.documentElement, storage: () => window.localStorage }
}

const localChanges = new Set<() => void>()

export function isNostalgiaOn(env: NostalgiaEnv = browserEnv()): boolean {
  return env.root.hasAttribute(NOSTALGIA_ATTR)
}

export function setNostalgia(on: boolean, env: NostalgiaEnv = browserEnv()): void {
  env.root.toggleAttribute(NOSTALGIA_ATTR, on)
  try {
    const storage = env.storage()
    if (on) storage?.setItem(NOSTALGIA_KEY, '1')
    else storage?.removeItem(NOSTALGIA_KEY)
  } catch {
    // The page preference still applies when storage is blocked.
  }
  localChanges.forEach((notify) => notify())
}

export function subscribeNostalgia(onChange: () => void): () => void {
  const notify = () => onChange()
  function onStorage(event: StorageEvent) {
    if (event.key !== NOSTALGIA_KEY) return
    document.documentElement.toggleAttribute(NOSTALGIA_ATTR, event.newValue === '1')
    onChange()
  }
  localChanges.add(notify)
  window.addEventListener('storage', onStorage)
  return () => {
    localChanges.delete(notify)
    window.removeEventListener('storage', onStorage)
  }
}
