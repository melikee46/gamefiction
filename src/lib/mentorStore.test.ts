import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  approveJuniorObservation,
  clearMemoryMentorApprovalsForTests,
  getJuniorApprovalRecord,
  isJuniorApproved,
} from './mentorStore'

describe('mentorStore yerel onay deposu', () => {
  beforeEach(() => {
    clearMemoryMentorApprovalsForTests()
    vi.restoreAllMocks()
    try {
      globalThis.localStorage?.clear()
    } catch {
      // localStorage mevcut değilse yok say
    }
  })

  it('kayıt yoksa varsayılan durumu döner', () => {
    const rec = getJuniorApprovalRecord('JR-1088', 'egitimde')
    expect(rec.status).toBe('egitimde')
    expect(rec.checklist.kilit_takildi).toBe(false)
    expect(isJuniorApproved('JR-1088')).toBe(false)
  })

  it('saha gözlemi onayını kaydeder ve junior durumunu günceller', () => {
    const saved = approveJuniorObservation('jr-1042', {
      kilit_takildi: true,
      sifir_enerji_dogrulandi: true,
      cikis_kontrolu_yapildi: true,
    })
    expect(saved.status).toBe('onaylandi')
    expect(saved.approvedAt).toBeDefined()
    expect(isJuniorApproved('JR-1042')).toBe(true)
    expect(getJuniorApprovalRecord('JR-1042', 'bekliyor').status).toBe('onaylandi')
  })

  it('localStorage erişimi engellendiğinde bellek içi yedeğe düşer', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    })

    approveJuniorObservation('JR-1042', {
      kilit_takildi: true,
      sifir_enerji_dogrulandi: true,
      cikis_kontrolu_yapildi: true,
    })
    expect(isJuniorApproved('JR-1042')).toBe(true)
    vi.unstubAllGlobals()
  })
})
