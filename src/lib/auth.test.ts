import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEMO_ACCOUNTS,
  authenticate,
  clearMemorySessionForTests,
  clearSession,
  loadSession,
  saveSession,
} from './auth'

describe('authenticate ve oturum yönetimi', () => {
  beforeEach(() => {
    clearMemorySessionForTests()
    vi.restoreAllMocks()
    try {
      globalThis.sessionStorage?.clear()
    } catch {
      // sessionStorage mevcut değilse yok say
    }
  })

  it('geçerli junior bilgileriyle giriş yapar', () => {
    const junior = DEMO_ACCOUNTS.juniors[0]
    const result = authenticate('junior', {
      fullName: junior.fullName,
      employeeCode: junior.employeeCode.toLowerCase(),
      pin: junior.pin,
    })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.session.role).toBe('junior')
      expect(result.session.displayName).toBe(junior.fullName)
      expect(result.session.identifier).toBe(junior.employeeCode)
    }
  })

  it('yanlış veya eksik junior bilgisinde Türkçe hata döner', () => {
    const emptyRes = authenticate('junior', {
      fullName: '',
      employeeCode: 'JR-1042',
      pin: '4821',
    })
    expect(emptyRes.ok).toBe(false)
    if (!emptyRes.ok) expect(emptyRes.error).toContain('Ad Soyad')

    const wrongRes = authenticate('junior', {
      fullName: 'Deniz Kaya',
      employeeCode: 'JR-1042',
      pin: '0000',
    })
    expect(wrongRes.ok).toBe(false)
  })

  it('geçerli mentor bilgileriyle giriş yapar ve hatalı şifreyi reddeder', () => {
    const okRes = authenticate('mentor', {
      username: DEMO_ACCOUNTS.mentor.username.toUpperCase(),
      password: DEMO_ACCOUNTS.mentor.password,
    })
    expect(okRes.ok).toBe(true)
    if (okRes.ok) {
      expect(okRes.session.role).toBe('mentor')
      expect(okRes.session.displayName).toBe(DEMO_ACCOUNTS.mentor.fullName)
    }

    const failRes = authenticate('mentor', {
      username: DEMO_ACCOUNTS.mentor.username,
      password: 'yanlis',
    })
    expect(failRes.ok).toBe(false)
  })

  it('sessionStorage erişimi engellendiğinde bellek içi yedeğe düşer', () => {
    const fakeStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    }
    vi.stubGlobal('sessionStorage', fakeStorage)

    const session = {
      role: 'junior' as const,
      displayName: 'Deniz Kaya',
      identifier: 'JR-1042',
    }
    saveSession(session)
    expect(loadSession()).toEqual(session)

    clearSession()
    expect(loadSession()).toBeNull()
    vi.unstubAllGlobals()
  })
})
