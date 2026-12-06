import { describe, expect, it } from 'vitest'
import { decideDevice, deviceLabel } from './devices'
import type { UserDevice } from '../types'

const dev = (id: string, lastSeen: string, revokedAt: string | null = null): UserDevice =>
  ({ userId: 'u', deviceId: id, label: null, createdAt: lastSeen, lastSeenAt: lastSeen, revokedAt })
const now = new Date('2027-03-01T12:00:00Z')
const base = { now, maxDevices: 1, cooldownDays: 30 }

describe('anti-partage : appareils', () => {
  it('premier appareil : ajouté', () => {
    expect(decideDevice([], 'A', { ...base, replace: false })).toEqual({ kind: 'add' })
  })
  it('même appareil : reconnu', () => {
    expect(decideDevice([dev('A', '2027-02-01T00:00:00Z')], 'A', { ...base, replace: false })).toEqual({ kind: 'known' })
  })
  it('second appareil (ex. l’ami) : bloqué, remplacement proposé', () => {
    expect(decideDevice([dev('A', '2027-02-01T00:00:00Z')], 'B', { ...base, replace: false }))
      .toEqual({ kind: 'blocked', canReplace: true, nextReplaceAt: null })
  })
  it('remplacement accepté : l’ancien appareil est retiré', () => {
    expect(decideDevice([dev('A', '2027-02-01T00:00:00Z')], 'B', { ...base, replace: true }))
      .toEqual({ kind: 'replace', revoke: ['A'] })
  })
  it('nouveau remplacement avant 30 jours : refusé avec la date', () => {
    const devices = [dev('A', '2027-02-01T00:00:00Z', '2027-02-20T12:00:00Z'), dev('B', '2027-02-25T00:00:00Z')]
    expect(decideDevice(devices, 'A', { ...base, replace: true }))
      .toEqual({ kind: 'blocked', canReplace: false, nextReplaceAt: '2027-03-22T12:00:00.000Z' })
  })
  it('après 30 jours : remplacement de nouveau possible', () => {
    const devices = [dev('A', '2027-01-01T00:00:00Z', '2027-01-15T00:00:00Z'), dev('B', '2027-02-25T00:00:00Z')]
    expect(decideDevice(devices, 'C', { ...base, replace: true })).toEqual({ kind: 'replace', revoke: ['B'] })
  })
  it('avec 2 appareils autorisés, on retire le moins récemment utilisé', () => {
    const devices = [dev('A', '2027-02-27T00:00:00Z'), dev('B', '2027-01-10T00:00:00Z')]
    expect(decideDevice(devices, 'C', { ...base, maxDevices: 2, replace: false }).kind).toBe('blocked')
    expect(decideDevice(devices, 'C', { ...base, maxDevices: 2, replace: true })).toEqual({ kind: 'replace', revoke: ['B'] })
  })
  it('libellé lisible', () => {
    expect(deviceLabel('Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe('Android · Chrome')
  })
})
