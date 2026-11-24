import '@testing-library/jest-dom/vitest'
import { afterEach, beforeEach, vi } from 'vitest'

// jsdom cannot draw Leaflet: every test gets the stand-in map of `src/ui/__mocks__/StallMap.tsx`.
vi.mock('./ui/StallMap')

// Browser tests never reach the network: `fetch` fails unless a test stubs it (see `stubFetch`).
// Server tests (node environment) keep the real `fetch`.
if (typeof window !== 'undefined') {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(() => Promise.reject(new TypeError('No network in tests'))))
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'onLine') // undoes `setOnline`
  })
}
