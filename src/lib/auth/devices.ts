// =====================================================================
// Anti-partage de compte (règles pures, testées dans devices.test.ts)
// • Un compte n'est utilisable que sur MAX_DEVICES appareil(s) enregistré(s).
// • Changer d'appareil est possible soi-même, mais au plus une fois
//   tous les REPLACE_COOLDOWN_DAYS jours : prêter son compte à un ami
//   bloquerait donc son propre téléphone pendant un mois.
// • Une seule session active à la fois (gérée dans session.ts).
// =====================================================================
import type { UserDevice } from '../types'

export const DEVICE_RULES = {
  maxDevices: Math.max(1, Number(process.env.MAX_DEVICES ?? 1)),
  replaceCooldownDays: Math.max(0, Number(process.env.DEVICE_REPLACE_COOLDOWN_DAYS ?? 30)),
}

export type DeviceDecision =
  | { kind: 'known' }
  | { kind: 'add' }
  | { kind: 'replace'; revoke: string[] }
  | { kind: 'blocked'; canReplace: boolean; nextReplaceAt: string | null }

export function decideDevice(
  devices: UserDevice[],
  deviceId: string,
  opts: { replace: boolean; now?: Date; maxDevices?: number; cooldownDays?: number },
): DeviceDecision {
  const now = opts.now ?? new Date()
  const max = opts.maxDevices ?? DEVICE_RULES.maxDevices
  const cooldownMs = (opts.cooldownDays ?? DEVICE_RULES.replaceCooldownDays) * 86_400_000
  const active = devices.filter((d) => !d.revokedAt)

  if (active.some((d) => d.deviceId === deviceId)) return { kind: 'known' }
  if (active.length < max) return { kind: 'add' }

  const lastReplacement = Math.max(0, ...devices.filter((d) => d.revokedAt).map((d) => new Date(d.revokedAt!).getTime()))
  const nextAllowed = lastReplacement ? lastReplacement + cooldownMs : 0
  const canReplace = now.getTime() >= nextAllowed
  if (opts.replace && canReplace) {
    // On libère la place en retirant les appareils les moins récemment utilisés.
    const lru = [...active].sort((a, b) => a.lastSeenAt.localeCompare(b.lastSeenAt))
    return { kind: 'replace', revoke: lru.slice(0, active.length - max + 1).map((d) => d.deviceId) }
  }
  return { kind: 'blocked', canReplace, nextReplaceAt: canReplace ? null : new Date(nextAllowed).toISOString() }
}

/** Libellé lisible d'un appareil à partir du User-Agent (ex. « Android · Chrome »). */
export function deviceLabel(ua: string | null): string {
  if (!ua) return 'Appareil inconnu'
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iPhone' : /Windows/i.test(ua) ? 'Windows' : /Mac OS/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'Autre'
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Navigateur'
  return `${os} · ${browser}`
}
