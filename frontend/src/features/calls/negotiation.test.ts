import { describe, expect, it } from 'vitest'
import { isPolitePeer, shouldIgnoreOffer } from './negotiation'

describe('perfect negotiation policy', () => {
  it('selects exactly one polite peer from stable participant ids', () => {
    expect(isPolitePeer('user-b', 'user-a')).toBe(true)
    expect(isPolitePeer('user-a', 'user-b')).toBe(false)
  })

  it('ignores colliding offers only on the impolite peer', () => {
    expect(shouldIgnoreOffer({ polite: false, collision: true })).toBe(true)
    expect(shouldIgnoreOffer({ polite: true, collision: true })).toBe(false)
    expect(shouldIgnoreOffer({ polite: false, collision: false })).toBe(false)
  })
})
