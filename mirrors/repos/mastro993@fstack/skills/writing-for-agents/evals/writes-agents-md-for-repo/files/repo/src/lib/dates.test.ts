import { expect, test } from 'vitest'
import { berthDay } from './dates.js'

test('a late arrival keeps its own day', () => {
  expect(berthDay(new Date('2026-03-01T23:30:00Z'))).toBe('2026-3-1')
})
