import { afterEach, vi } from 'vitest'
import { paymentsOn } from './deposits/providers'

// the database suites run as a server that takes payments, whatever secrets the machine has
// a test of a server without payments switches this off, and we switch it on again after each test
vi.mock(import('./deposits/providers'), async (original) => ({
  ...(await original()),
  paymentsOn: vi.fn(() => true),
}))

afterEach(() => {
  vi.mocked(paymentsOn).mockReturnValue(true)
})
