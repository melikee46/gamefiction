import { z } from 'zod'

export type AuthRole = 'junior' | 'mentor'

export type AuthSession = {
  role: AuthRole
  displayName: string
  identifier: string
}

export type JuniorCredentials = {
  fullName: string
  employeeCode: string
  pin: string
}

export type MentorCredentials = {
  username: string
  password: string
}

export type AuthResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: string }

const SESSION_KEY = 'usta-yolu-session'
const memorySession = new Map<string, string>()

const sessionSchema = z.object({
  role: z.enum(['junior', 'mentor']),
  displayName: z.string().min(1),
  identifier: z.string().min(1),
})

export const DEMO_ACCOUNTS = {
  juniors: [
    {
      fullName: 'Deniz Kaya',
      employeeCode: 'JR-1042',
      pin: '4821',
    },
    {
      fullName: 'Emre Demir',
      employeeCode: 'JR-1088',
      pin: '7394',
    },
  ],
  mentor: {
    fullName: 'Mehmet Usta',
    username: 'usta@opsia.demo',
    password: 'usta2026',
  },
} as const

function normalizeText(value: string): string {
  return value.trim().toLocaleLowerCase('tr-TR')
}

export function authenticate(
  role: 'junior',
  credentials: JuniorCredentials,
): AuthResult
export function authenticate(
  role: 'mentor',
  credentials: MentorCredentials,
): AuthResult
export function authenticate(
  role: AuthRole,
  credentials: JuniorCredentials | MentorCredentials,
): AuthResult {
  if (role === 'junior') {
    const { fullName, employeeCode, pin } = credentials as JuniorCredentials
    const cleanName = fullName.trim()
    const cleanCode = employeeCode.trim().toUpperCase()
    const cleanPin = pin.trim()

    if (!cleanName || !cleanCode || !cleanPin) {
      return {
        ok: false,
        error: 'Lütfen Ad Soyad, Sicil No ve PIN alanlarını doldurun.',
      }
    }

    const match = DEMO_ACCOUNTS.juniors.find(
      (acc) =>
        normalizeText(acc.fullName) === normalizeText(cleanName) &&
        acc.employeeCode.toUpperCase() === cleanCode &&
        acc.pin === cleanPin,
    )

    if (!match) {
      return {
        ok: false,
        error: 'Bilgiler eşleşmedi. Demo hesaplarından birini kullanarak tekrar deneyin.',
      }
    }

    return {
      ok: true,
      session: {
        role: 'junior',
        displayName: match.fullName,
        identifier: match.employeeCode,
      },
    }
  }

  const { username, password } = credentials as MentorCredentials
  const cleanUser = username.trim().toLowerCase()
  const cleanPassword = password.trim()

  if (!cleanUser || !cleanPassword) {
    return {
      ok: false,
      error: 'Lütfen kullanıcı adı/e-posta ve şifre alanlarını doldurun.',
    }
  }

  const isMentorMatch =
    cleanUser === DEMO_ACCOUNTS.mentor.username.toLowerCase() &&
    cleanPassword === DEMO_ACCOUNTS.mentor.password

  if (!isMentorMatch) {
    return {
      ok: false,
      error: 'Kullanıcı adı veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.',
    }
  }

  return {
    ok: true,
    session: {
      role: 'mentor',
      displayName: DEMO_ACCOUNTS.mentor.fullName,
      identifier: DEMO_ACCOUNTS.mentor.username,
    },
  }
}

export function saveSession(session: AuthSession): void {
  const serialized = JSON.stringify(session)
  memorySession.set(SESSION_KEY, serialized)
  try {
    globalThis.sessionStorage?.setItem(SESSION_KEY, serialized)
  } catch {
    // sessionStorage erişimi engelliyse bellek içi oturum kullanılır.
  }
}

export function loadSession(): AuthSession | null {
  let raw: string | null = null
  try {
    raw = globalThis.sessionStorage?.getItem(SESSION_KEY) ?? null
  } catch {
    raw = null
  }
  if (!raw) {
    raw = memorySession.get(SESSION_KEY) ?? null
  }
  if (!raw) return null

  try {
    const parsed = JSON.parse(raw)
    const validated = sessionSchema.safeParse(parsed)
    return validated.success ? validated.data : null
  } catch {
    return null
  }
}

export function clearSession(): void {
  memorySession.delete(SESSION_KEY)
  try {
    globalThis.sessionStorage?.removeItem(SESSION_KEY)
  } catch {
    // Bellek içi temizlik tamamlandı.
  }
}

export function clearMemorySessionForTests(): void {
  memorySession.clear()
}
