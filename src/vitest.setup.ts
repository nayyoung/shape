// Array.prototype.findLast is ES2023 (Node 18.19+/20+). Dexie 4 uses it at
// query time. This test suite may run under Node 17 in some environments,
// where it is missing — so polyfill it. No-op on runtimes that already have it
// (and on real browsers, the app's actual target).
if (!('findLast' in Array.prototype)) {
  Object.defineProperty(Array.prototype, 'findLast', {
    value(predicate: (value: unknown, index: number, array: unknown[]) => boolean, thisArg?: unknown) {
      for (let i = this.length - 1; i >= 0; i--) {
        if (predicate.call(thisArg, this[i], i, this)) return this[i]
      }
      return undefined
    },
    configurable: true,
    writable: true,
  })
}

import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
