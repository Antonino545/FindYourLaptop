import '@testing-library/jest-dom'

// jsdom (used by Vitest) can report localStorage as undefined in some Node versions.
// Provide a simple in-memory stub so LanguageContext initialisation doesn't crash.
if (typeof localStorage === 'undefined') {
  const store: Record<string, string> = {}
  const localStorageStub = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => { store[key] = value },
    removeItem: (key: string) => { delete store[key] },
    clear: () => { Object.keys(store).forEach(k => delete store[k]) },
    get length() { return Object.keys(store).length },
    key: (i: number) => Object.keys(store)[i] ?? null,
  }
  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageStub,
    writable: true,
  })
}
