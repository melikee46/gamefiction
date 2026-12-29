import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { mentorMock, uiText } from '../content'
import { initialState, type GameState } from '../game/state'
import { clearSession, loadSession } from '../lib/auth'
import {
  type MentorChecklistState,
  type MentorStatus,
  approveJuniorObservation,
  emptyMentorChecklist,
  getJuniorApprovalRecord,
} from '../lib/mentorStore'
import { BadgeGrid } from '../components/BadgeGrid'
import { IconCheck, IconClock, IconLogout, IconStatusDot } from '../components/Icons'
import { Badge, Button, Card, ScreenShell } from '../components/ui'

type MentorJunior = (typeof mentorMock)[number]
const checklistKeys: Array<keyof MentorChecklistState> = [
  'kilit_takildi',
  'sifir_enerji_dogrulandi',
  'cikis_kontrolu_yapildi',
]

function renderStatusBadge(status: MentorStatus) {
  const label = uiText.mentorPanel.statusLabels[status]
  if (status === 'onaylandi') {
    return (
      <Badge className="is-ok">
        <IconCheck size={12} />
        {label}
      </Badge>
    )
  }
  if (status === 'bekliyor') {
    return (
      <Badge className="is-accent">
        <IconClock size={12} />
        {label}
      </Badge>
    )
  }
  return (
    <Badge>
      <IconStatusDot done={false} size={12} />
      {label}
    </Badge>
  )
}

export function MentorPanel() {
  const navigate = useNavigate()
  const session = loadSession()
  const t = uiText.mentorPanel

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [checklist, setChecklist] = useState<MentorChecklistState>(emptyMentorChecklist)
  const [, setRevision] = useState(0)

  if (!session || session.role !== 'mentor') {
    return <Navigate to="/" replace />
  }

  const handleLogout = () => {
    clearSession()
    navigate('/', { replace: true })
  }

  const selectedJunior: MentorJunior | undefined = selectedId
    ? mentorMock.find((j) => j.id === selectedId)
    : undefined

  const openDetail = (junior: MentorJunior) => {
    const record = getJuniorApprovalRecord(
      junior.sicilNo,
      junior.varsayilanDurum as MentorStatus,
    )
    setChecklist({ ...record.checklist })
    setSelectedId(junior.id)
  }

  const backToList = () => {
    setSelectedId(null)
    setChecklist({ ...emptyMentorChecklist })
  }

  if (selectedJunior) {
    const record = getJuniorApprovalRecord(
      selectedJunior.sicilNo,
      selectedJunior.varsayilanDurum as MentorStatus,
    )
    const isApproved = record.status === 'onaylandi'
    const allChecked = checklistKeys.every((key) => checklist[key])

    const juniorBadgeState: GameState = {
      ...initialState,
      digitalBadge: selectedJunior.rozetler.includes('dijital'),
      tamamlananSeviyeler: [
        ...(selectedJunior.rozetler.includes('dijital') ? ['s1'] : []),
        ...(selectedJunior.rozetler.includes('depolanmis-enerji') ? ['s2'] : []),
        ...(selectedJunior.rozetler.includes('tekrar') ? ['s3'] : []),
        ...(selectedJunior.rozetler.includes('teknik') ? ['s4'] : []),
      ],
      goldBadge: isApproved,
      mentorApproved: isApproved,
    }

    const handleToggle = (key: keyof MentorChecklistState) => {
      if (isApproved) return
      setChecklist((prev) => ({ ...prev, [key]: !prev[key] }))
    }

    const handleApprove = () => {
      if (!allChecked || isApproved) return
      approveJuniorObservation(selectedJunior.sicilNo, checklist)
      setRevision((value) => value + 1)
    }

    return (
      <div className="phone-stage">
        <div className="phone">
          <ScreenShell>
            <header className="topbar">
              <span className="wordmark">{uiText.brand}</span>
              <button type="button" className="logout-btn" onClick={handleLogout}>
                <IconLogout size={15} />
                {uiText.auth.logoutButton}
              </button>
            </header>

            <button type="button" className="auth-back-link" onClick={backToList}>
              {t.backToList}
            </button>

            <Card className="mentor-detail-hero">
              <div className="mentor-junior-head">
                <div>
                  <h1 className="mentor-detail-name">{selectedJunior.ad}</h1>
                  <small className="mono muted">{selectedJunior.sicilNo}</small>
                </div>
                {renderStatusBadge(record.status)}
              </div>
              <div className="mentor-junior-progress">
                <div className="mentor-junior-meta">
                  <span className="muted microcopy">{t.progressLabel}</span>
                  <strong className="mono">%{selectedJunior.ilerlemeYuzde}</strong>
                </div>
                <div
                  className="progress"
                  aria-label={`${selectedJunior.ad} ${t.progressLabel}`}
                >
                  <span style={{ width: `${selectedJunior.ilerlemeYuzde}%` }} />
                </div>
              </div>
            </Card>

            <div className="section-title">{t.modulesTitle}</div>
            <p className="muted microcopy mentor-section-intro">{t.modulesIntro}</p>
            <Card>
              {selectedJunior.moduller.map((mod) => (
                <div className="metric-row" key={mod.kod}>
                  <span>
                    <strong className="mono">{mod.kod}</strong> · {mod.baslik}
                  </span>
                  <Badge className={mod.tamamlandi ? 'is-ok' : ''}>
                    <IconStatusDot done={mod.tamamlandi} size={12} />
                    {mod.tamamlandi ? t.moduleDone : t.modulePending}
                  </Badge>
                </div>
              ))}
            </Card>

            <div className="section-title">{t.badgesTitle}</div>
            <p className="muted microcopy mentor-section-intro">{t.badgesIntro}</p>
            <BadgeGrid state={juniorBadgeState} compact />

            <div className="section-title">{t.competencyTitle}</div>
            <p className="muted microcopy mentor-section-intro">{t.competencyIntro}</p>
            <Card>
              {selectedJunior.yetkinlikOzeti.map((item) => (
                <div className="metric-row" key={item.etiket}>
                  <span>{item.etiket}</span>
                  <strong className="microcopy">
                    {isApproved ? t.statusLabels.onaylandi : item.durum}
                  </strong>
                </div>
              ))}
            </Card>

            <div className="section-title">{t.observationTitle}</div>
            <p className="muted microcopy mentor-section-intro">{t.observationIntro}</p>
            <Card>
              {checklistKeys.map((key) => (
                <label className="check-row" key={key}>
                  <input
                    type="checkbox"
                    checked={isApproved ? true : checklist[key]}
                    disabled={isApproved}
                    onChange={() => handleToggle(key)}
                  />
                  <span>{t.checks[key]}</span>
                </label>
              ))}

              <div style={{ marginTop: 14 }}>
                {isApproved ? (
                  <p className="mentor-badge" role="status" aria-live="polite" style={{ margin: 0 }}>
                    <IconCheck size={14} /> {t.approvedNotice}
                  </p>
                ) : (
                  <Button variant="safe" disabled={!allChecked} onClick={handleApprove}>
                    {t.approveButton}
                  </Button>
                )}
              </div>
            </Card>

            <p className="safety-footer">{t.safetyNote}</p>
          </ScreenShell>
        </div>
      </div>
    )
  }

  return (
    <div className="phone-stage">
      <div className="phone">
        <ScreenShell>
          <header className="topbar">
            <span className="wordmark">{uiText.brand}</span>
            <button type="button" className="logout-btn" onClick={handleLogout}>
              <IconLogout size={15} />
              {uiText.auth.logoutButton}
            </button>
          </header>

          <div className="demo-copy">
            <span className="eyebrow">{t.eyebrow}</span>
            <h1>{t.listTitle}</h1>
            <p className="muted">{t.listIntro}</p>
          </div>

          <div className="stack">
            {mentorMock.map((junior) => {
              const record = getJuniorApprovalRecord(
                junior.sicilNo,
                junior.varsayilanDurum as MentorStatus,
              )
              return (
                <button
                  type="button"
                  key={junior.id}
                  className="level-card mentor-junior-btn"
                  onClick={() => openDetail(junior)}
                >
                  <div className="mentor-junior-head">
                    <div>
                      <strong>{junior.ad}</strong>
                      <small className="mono muted">{junior.sicilNo}</small>
                    </div>
                    {renderStatusBadge(record.status)}
                  </div>
                  <div className="mentor-junior-progress">
                    <div className="mentor-junior-meta">
                      <span className="muted microcopy">{junior.sonModul}</span>
                      <strong className="mono">%{junior.ilerlemeYuzde}</strong>
                    </div>
                    <div
                      className="progress"
                      aria-label={`${junior.ad} ${t.progressLabel}`}
                    >
                      <span style={{ width: `${junior.ilerlemeYuzde}%` }} />
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          <p className="safety-footer">{t.safetyNote}</p>
        </ScreenShell>
      </div>
    </div>
  )
}
