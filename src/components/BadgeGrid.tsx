import { motion } from 'motion/react'
import { levelsData, uiText } from '../content'
import type { GameState } from '../game/state'
import { IconCompass, IconHeadphones, IconLock, IconScale, IconShieldCheck } from './Icons'

function renderBadgeIcon(id: string) {
  switch (id) {
    case 'dijital':
      return <IconCompass size={26} />
    case 'depolanmis-enerji':
      return <IconShieldCheck size={26} />
    case 'tekrar':
      return <IconScale size={26} />
    case 'teknik':
      return <IconCompass size={26} />
    case 'altin':
      return <IconHeadphones size={26} />
    default:
      return <IconCompass size={26} />
  }
}

export function isBadgeEarned(state: GameState, id: string): boolean {
  if (id === 'dijital') return state.digitalBadge || state.tamamlananSeviyeler.includes('s1')
  if (id === 'depolanmis-enerji') return state.tamamlananSeviyeler.includes('s2')
  if (id === 'tekrar') return state.tamamlananSeviyeler.includes('s3')
  if (id === 'teknik') return state.tamamlananSeviyeler.includes('s4')
  if (id === 'altin') return state.goldBadge
  return false
}

export function BadgeGrid({ state, compact = false }: { state: GameState; compact?: boolean }) {
  const t = uiText.badgesScreen

  return (
    <div className={`badge-grid ${compact ? 'is-compact' : ''}`}>
      {levelsData.rozetler.map((badge) => {
        const earned = isBadgeEarned(state, badge.id)
        const mentorLocked = badge.durum === 'mentor_kilitli' && !earned

        return (
          <motion.div
            key={badge.id}
            className={`badge-tile ${earned ? 'is-earned' : ''} ${mentorLocked ? 'is-locked' : ''}`}
            data-badge-id={badge.id}
            data-earned={earned ? 'true' : 'false'}
            initial={earned ? { scale: 0.94 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            <div className={`badge-icon-wrap ${earned ? 'is-earned' : ''}`} aria-hidden="true">
              {renderBadgeIcon(badge.id)}
            </div>
            <span className={`badge ${earned ? 'is-accent' : ''}`}>
              {!earned && <IconLock size={12} />}
              {earned ? t.earned : mentorLocked ? t.mentorRequired : t.locked}
            </span>
            <strong>{badge.baslik}</strong>
            {!compact && <p>{badge.aciklama}</p>}
          </motion.div>
        )
      })}
    </div>
  )
}
