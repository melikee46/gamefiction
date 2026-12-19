import { z } from 'zod'

export type MentorStatus = 'egitimde' | 'bekliyor' | 'onaylandi'

export type MentorChecklistState = {
  kilit_takildi: boolean
  sifir_enerji_dogrulandi: boolean
  cikis_kontrolu_yapildi: boolean
}

export type MentorApprovalRecord = {
  status: MentorStatus
  checklist: MentorChecklistState
  approvedAt?: string
}

const STORAGE_KEY = 'usta-yolu-mentor-approvals'
const memoryStore = new Map<string, string>()

export const emptyMentorChecklist: MentorChecklistState = {
  kilit_takildi: false,
  sifir_enerji_dogrulandi: false,
  cikis_kontrolu_yapildi: false,
}

const checklistSchema = z.object({
  kilit_takildi: z.boolean(),
  sifir_enerji_dogrulandi: z.boolean(),
  cikis_kontrolu_yapildi: z.boolean(),
})

const recordSchema = z.object({
  status: z.enum(['egitimde', 'bekliyor', 'onaylandi']),
  checklist: checklistSchema,
  approvedAt: z.string().optional(),
})

const storeSchema = z.record(z.string(), recordSchema)

function normalizeKey(sicilNo: string): string {
  return sicilNo.trim().toUpperCase()
}

export function loadMentorApprovals(): Record<string, MentorApprovalRecord> {
  let raw: string | null = null
  try {
    raw = globalThis.localStorage?.getItem(STORAGE_KEY) ?? null
  } catch {
    raw = null
  }
  if (!raw) {
    raw = memoryStore.get(STORAGE_KEY) ?? null
  }
  if (!raw) return {}

  try {
    const parsed = JSON.parse(raw)
    const validated = storeSchema.safeParse(parsed)
    return validated.success ? validated.data : {}
  } catch {
    return {}
  }
}

function saveMentorApprovals(records: Record<string, MentorApprovalRecord>): void {
  const serialized = JSON.stringify(records)
  memoryStore.set(STORAGE_KEY, serialized)
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, serialized)
  } catch {
    // localStorage erişimi yoksa bellek içi yedek kullanılır.
  }
}

export function getJuniorApprovalRecord(
  sicilNo: string,
  defaultStatus: MentorStatus = 'egitimde',
): MentorApprovalRecord {
  const records = loadMentorApprovals()
  const key = normalizeKey(sicilNo)
  return (
    records[key] ?? {
      status: defaultStatus,
      checklist: { ...emptyMentorChecklist },
    }
  )
}

export function approveJuniorObservation(
  sicilNo: string,
  checklist: MentorChecklistState,
): MentorApprovalRecord {
  const key = normalizeKey(sicilNo)
  const current = loadMentorApprovals()
  const nextRecord: MentorApprovalRecord = {
    status: 'onaylandi',
    checklist: { ...checklist },
    approvedAt: new Date().toISOString(),
  }
  saveMentorApprovals({
    ...current,
    [key]: nextRecord,
  })
  return nextRecord
}

export function isJuniorApproved(sicilNo: string | null | undefined): boolean {
  if (!sicilNo) return false
  const records = loadMentorApprovals()
  const key = normalizeKey(sicilNo)
  return records[key]?.status === 'onaylandi'
}

export function clearMemoryMentorApprovalsForTests(): void {
  memoryStore.clear()
}
