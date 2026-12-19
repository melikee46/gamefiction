import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { characters, cards as criticalCards, levelsData, uiText } from '../content'
import { initialState, loadState, markDaily, saveState } from '../game/state'
import type { GameState, KkdState } from '../game/state'
import type { GameCard, GameOption } from '../game/types'
import { OperatorSilhouette } from '../components/OperatorSilhouette'
import { ScenarioArt } from '../components/ScenarioArt'
import { Badge, Button, Card, ScreenShell } from '../components/ui'
import { BadgeGrid } from '../components/BadgeGrid'
import { JuniorSteps } from '../components/JuniorSteps'
import { CellMap } from '../components/CellMap'
import { GeneralScenario } from './GeneralScenario'
import { flushEventQueue, recordCompletion, recordEvent } from '../lib/supabase'
import { clearSession, loadSession } from '../lib/auth'
import { isJuniorApproved } from '../lib/mentorStore'
import { SafeContentScreen } from '../components/ErrorBoundary'
import { triggerCautionFeedback, useAudioFeedback } from '../lib/feedback'
import { IconAlert, IconCheck, IconClock, IconLogout, IconStop, IconVolume } from '../components/Icons'

type Character = typeof characters[number]
type Phase = 'select' | 'menu' | 'general' | 'play' | 'result' | 'rewind' | 'summary' | 'badges'

function findLevelAndCard(targetCardId: string): {
  levelId: string
  variantIndex: number
  cards: GameCard[]
  variantNote?: string
} | null {
  if (criticalCards.some((c) => c.id === targetCardId)) {
    return { levelId: 's1', variantIndex: 0, cards: criticalCards }
  }
  const s2 = levelsData.seviyeler.find((l) => l.id === 's2')
  if (s2?.kartlar?.some((c) => c.id === targetCardId)) {
    return { levelId: 's2', variantIndex: 0, cards: s2.kartlar }
  }
  const s3 = levelsData.seviyeler.find((l) => l.id === 's3')
  const variants = s3?.varyantlar ?? []
  for (let i = 0; i < variants.length; i += 1) {
    const v = variants[i]
    if (v.kartlar.some((c) => c.id === targetCardId)) {
      return { levelId: 's3', variantIndex: i, cards: v.kartlar, variantNote: v.ramak_kala }
    }
  }
  return null
}

function getLevelCards(levelId: string, variantIndex = 0): {
  cards: GameCard[]
  variantNote?: string
  kod: string
  baslik: string
  rozetId?: string
} {
  if (levelId === 's2') {
    const s2 = levelsData.seviyeler.find((l) => l.id === 's2')
    return {
      cards: s2?.kartlar ?? criticalCards,
      kod: s2?.kod ?? 'S2',
      baslik: s2?.baslik ?? 'Depolanmış enerji',
      rozetId: s2?.rozet_id,
    }
  }
  if (levelId === 's3') {
    const s3 = levelsData.seviyeler.find((l) => l.id === 's3')
    const variants = s3?.varyantlar ?? []
    const picked = variants[variantIndex % Math.max(1, variants.length)]
    return {
      cards: picked?.kartlar ?? criticalCards,
      variantNote: picked?.ramak_kala,
      kod: s3?.kod ?? 'S3',
      baslik: picked?.baslik ?? s3?.baslik ?? 'Tekrar',
      rozetId: s3?.rozet_id,
    }
  }
  const s1 = levelsData.seviyeler.find((l) => l.id === 's1')
  return {
    cards: criticalCards,
    kod: s1?.kod ?? 'S1',
    baslik: s1?.baslik ?? 'Kilitle ve doğrula',
    rozetId: s1?.rozet_id,
  }
}

function SafetyStop({ onStop }: { onStop: () => void }) {
  return (
    <button type="button" className="fixed-stop" onClick={onStop}>
      <IconStop size={14} />
      {uiText.play.stopButton}
    </button>
  )
}

function CharacterSelect({
  initialSelectedId,
  initialName,
  juryMode,
  onChoose,
  onSkip,
}: {
  initialSelectedId: string | null
  initialName: string
  juryMode: boolean
  onChoose: (character: Character, name: string) => void
  onSkip: () => void
}) {
  const [selected, setSelected] = useState<Character | null>(
    () => characters.find((c) => c.id === initialSelectedId) ?? null,
  )
  const [name, setName] = useState(initialName)
  const t = uiText.characterSelect

  return (
    <ScreenShell>
      <header className="topbar">
        <span className="wordmark">{uiText.brand}</span>
        <Badge>{t.badge}</Badge>
      </header>
      <div className="demo-copy">
        <span className="eyebrow">{t.eyebrow}</span>
        <h1>
          {t.titleLine1}
          <br />
          {t.titleLine2}
        </h1>
        <p className="muted">{t.subtitle}</p>
      </div>
      <div className="character-grid">
        {characters.map((character) => (
          <button
            type="button"
            className={`character-choice ${selected?.id === character.id ? 'is-selected' : ''}`}
            key={character.id}
            aria-pressed={selected?.id === character.id}
            onClick={() => setSelected(character)}
          >
            <OperatorSilhouette silhouette={character.silhouette} size={68} />
            <strong>{character.ad}</strong>
            <small>{character.rol}</small>
          </button>
        ))}
      </div>
      <label className="field-label" htmlFor="player-name">
        {t.nameLabel}
      </label>
      <input
        id="player-name"
        className="name-input"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={t.namePlaceholder}
      />
      <div className="stack">
        <Button disabled={!selected} onClick={() => selected && onChoose(selected, name)}>
          {t.start}
        </Button>
        {juryMode && (
          <Button variant="ghost" onClick={onSkip}>
            {t.skip}
          </Button>
        )}
      </div>
      <p className="muted microcopy">{t.kkdNote}</p>
    </ScreenShell>
  )
}

function LevelSummary({
  state,
  displayName,
  levelTitle,
  earnedOutcomes,
  stopCount,
  mentorApproved,
  onLogout,
  onToBadges,
  onBackToMap,
}: {
  state: GameState
  displayName?: string
  levelTitle: string
  earnedOutcomes: string[]
  stopCount: number
  mentorApproved: boolean
  onLogout?: () => void
  onToBadges: () => void
  onBackToMap: () => void
}) {
  const t = uiText.summary
  return (
    <ScreenShell>
      <header className="topbar">
        <span className="wordmark">{uiText.brand}</span>
        <div className="badge-stack">
          <Badge className="is-ok">Tamamlandı</Badge>
          {onLogout && (
            <button type="button" className="logout-btn" onClick={onLogout}>
              <IconLogout size={14} />
              {uiText.auth.logoutButton}
            </button>
          )}
        </div>
      </header>
      {onLogout && <JuniorSteps activeStep={3} />}
      <div className="demo-copy">
        <span className="eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p className="muted">
          {displayName ? `${displayName} · ` : ''}
          {levelTitle}
        </p>
      </div>
      <Card>
        <strong className="eyebrow">{t.outcomesTitle}</strong>
        <div className="summary-list">
          {earnedOutcomes.map((label) => (
            <div className="summary-row" key={label}>
              <IconCheck size={16} />
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="metric-row">
          <span>{t.stopCountLabel}</span>
          <strong className="mono">{stopCount}</strong>
        </div>
        <div className="metric-row">
          <span>{t.mentorEvaluationLabel}</span>
          <Badge className={mentorApproved ? 'is-ok' : 'is-accent'}>
            {mentorApproved ? <IconCheck size={12} /> : <IconClock size={12} />}
            {mentorApproved ? t.mentorApproved : t.mentorPending}
          </Badge>
        </div>
        <p className="muted microcopy" style={{ marginTop: 8, marginBottom: 0 }}>
          {t.stopCountNote}
        </p>
      </Card>
      <div className="section-title" style={{ marginTop: 14 }}>
        {uiText.badgesScreen.title}
      </div>
      <BadgeGrid state={state} compact />
      <Card dark>
        <p className="muted microcopy" style={{ margin: 0 }}>
          {t.body}
        </p>
      </Card>
      <div className="stack" style={{ marginTop: 14 }}>
        <Button onClick={onToBadges}>{t.toBadges}</Button>
        <Button variant="ghost" onClick={onBackToMap}>
          {t.toMap}
        </Button>
      </div>
    </ScreenShell>
  )
}

function BadgesScreen({
  state,
  onLogout,
  onBack,
}: {
  state: GameState
  onLogout?: () => void
  onBack: () => void
}) {
  const t = uiText.badgesScreen

  return (
    <ScreenShell>
      <header className="topbar">
        <span className="wordmark">{uiText.brand}</span>
        <div className="badge-stack">
          <Badge>{t.title}</Badge>
          {onLogout && (
            <button type="button" className="logout-btn" onClick={onLogout}>
              <IconLogout size={14} />
              {uiText.auth.logoutButton}
            </button>
          )}
        </div>
      </header>
      {onLogout && <JuniorSteps activeStep={4} />}
      <div className="demo-copy">
        <span className="eyebrow">{t.eyebrow}</span>
        <h1>{t.title}</h1>
        <p className="muted">{t.subtitle}</p>
      </div>
      <BadgeGrid state={state} />
      <Button variant="ghost" onClick={onBack}>
        {t.backToMap}
      </Button>
    </ScreenShell>
  )
}

export function Demo({ forceOffline = false }: { forceOffline?: boolean }) {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const modParam = searchParams.get('mod')
  const juryMode = modParam === 'jüri' || modParam === 'juri'
  const showcasePlay = searchParams.get('vitrin') === 'play'
  const requestedCardId = searchParams.get('kart')
  const session = loadSession()
  const isJuniorSession = session?.role === 'junior'
  const needsLogin = !requestedCardId && !juryMode && !forceOffline && !isJuniorSession && !showcasePlay

  const [state, setState] = useState<GameState>(() => {
    if (juryMode) return { ...initialState }
    const loaded = loadState()
    if (isJuniorSession && session) {
      return {
        ...loaded,
        karakter: loaded.karakter ?? characters[0].id,
        oyuncuAdi: session.displayName,
      }
    }
    return loaded
  })

  const initialTarget = requestedCardId ? findLevelAndCard(requestedCardId) : null
  const requestedLevel = searchParams.get('seviye')
  const [activeLevelId, setActiveLevelId] = useState<string>(() => initialTarget?.levelId ?? (['s1', 's2', 's3'].includes(requestedLevel ?? '') ? requestedLevel! : 's1'))
  const [variantIndex, setVariantIndex] = useState<number>(() => initialTarget?.variantIndex ?? 0)
  const [phase, setPhase] = useState<Phase>(() =>
    requestedCardId ? 'play' : showcasePlay ? 'select' : isJuniorSession ? 'menu' : state.karakter ? 'menu' : 'select',
  )
  const [cardId, setCardId] = useState<string>(requestedCardId || 'kritik-01')
  const [result, setResult] = useState<GameOption | null>(null)
  const [mentor, setMentor] = useState(false)
  const [rewindNote, setRewindNote] = useState(false)
  const [stopMessage, setStopMessage] = useState(false)
  const [speechFallbackNote, setSpeechFallbackNote] = useState(false)
  const [sessionStops, setSessionStops] = useState(0)
  const [sessionOutcomes, setSessionOutcomes] = useState<string[]>([])
  const { isUnlocked, hasTrVoice, unlockAudio, speakTurkish } = useAudioFeedback()

  const character = characters.find((item) => item.id === state.karakter) ?? characters[0]
  const levelInfo = useMemo(
    () => getLevelCards(activeLevelId, variantIndex),
    [activeLevelId, variantIndex],
  )
  const card = levelInfo.cards.find((item) => item.id === cardId)
  const safeCard = card ?? levelInfo.cards[0]

  const options = useMemo(
    () => [...safeCard.secenekler].sort(() => Math.random() - 0.5),
    [safeCard.id],
  )

  useEffect(() => {
    if (requestedCardId) {
      const found = findLevelAndCard(requestedCardId)
      if (found) {
        setActiveLevelId(found.levelId)
        setVariantIndex(found.variantIndex)
      }
      setCardId(requestedCardId)
      setPhase('play')
    }
  }, [requestedCardId])

  useEffect(() => {
    if (!forceOffline) void flushEventQueue()
    if (phase !== 'rewind') return
    const timer = window.setTimeout(() => {
      setRewindNote(true)
      setPhase('play')
    }, 1250)
    return () => window.clearTimeout(timer)
  }, [phase, forceOffline])

  if (needsLogin) {
    return <Navigate to="/" replace />
  }

  const displayName = isJuniorSession && session ? session.displayName : state.oyuncuAdi || undefined

  const handleLogout = isJuniorSession
    ? () => {
        clearSession()
        navigate('/', { replace: true })
      }
    : undefined

  const mentorApproved = isJuniorSession && session ? isJuniorApproved(session.identifier) : false
  const effectiveState: GameState = mentorApproved
    ? { ...state, goldBadge: true, mentorApproved: true }
    : state

  if (!card) {
    return (
      <SafeContentScreen
        onReturn={() => {
          setActiveLevelId('s1')
          setCardId('kritik-01')
          setResult(null)
          setPhase(state.karakter ? 'menu' : 'select')
          if (requestedCardId) {
            setSearchParams({})
          }
        }}
      />
    )
  }

  const persist = (next: GameState) => {
    setState(next)
    if (!juryMode) {
      saveState(next)
    }
  }

  const chooseCharacter = (picked: Character, playerName: string) => {
    persist(markDaily({ ...state, karakter: picked.id, oyuncuAdi: playerName }))
    setPhase('menu')
  }

  const skipForJury = () => {
    persist(markDaily({ ...initialState, karakter: characters[0].id }))
    setPhase('menu')
  }

  const startLevel = (levelId: string, startCardId?: string) => {
    const nextVariant =
      levelId === 's3'
        ? Math.floor(Math.random() * Math.max(1, levelsData.seviyeler.find((l) => l.id === 's3')?.varyantlar?.length ?? 1))
        : 0
    const info = getLevelCards(levelId, nextVariant)
    setActiveLevelId(levelId)
    setVariantIndex(nextVariant)
    setCardId(startCardId ?? info.cards[0].id)
    setResult(null)
    setMentor(false)
    setRewindNote(false)
    setSpeechFallbackNote(false)
    setSessionStops(0)
    setSessionOutcomes([])
    setPhase('play')
  }

  const stop = () => {
    if (!forceOffline) void recordEvent(card.id, 'dur')
    setStopMessage(true)
    setSessionStops((prev) => prev + 1)
    const next = {
      ...state,
      durVeSorSayisi: state.durVeSorSayisi + 1,
    }
    persist(next)
    window.setTimeout(() => setStopMessage(false), 2300)
  }

  const updateKkdForCard = (currentKkd: KkdState, targetCard: GameCard, tip: GameOption['tip']): KkdState => {
    if (tip === 'yanlis') {
      if (targetCard.kazanim_id === 'kkd') {
        return { ...currentKkd, gozluk: 'forehead' }
      }
      return currentKkd
    }
    if (targetCard.kazanim_id === 'kkd') {
      return { kask: true, gozluk: 'eyes', eldiven: true }
    }
    if (targetCard.kazanim_id === 'kilit') {
      return { ...currentKkd, eldiven: true }
    }
    if (targetCard.kazanim_id === 'guvenli-durdurma' || targetCard.kazanim_id === 'sifir-enerji') {
      return { ...currentKkd, kask: true }
    }
    return currentKkd
  }

  const choose = (option: GameOption) => {
    if (!forceOffline) void recordEvent(card.id, option.tip)
    setResult(option)

    const nextKkd = updateKkdForCard(state.kkd, card, option.tip)

    if (option.tip === 'yanlis') {
      triggerCautionFeedback(180)
      if (nextKkd !== state.kkd) {
        persist({ ...state, kkd: nextKkd })
      }
      setMentor(false)
      setRewindNote(false)
      setPhase('rewind')
      return
    }

    setMentor(option.tip === 'yardim')
    const outcomeDef = levelsData.kazanimlar.find((k) => k.id === card.kazanim_id)
    if (outcomeDef) {
      setSessionOutcomes((prev) => [...new Set([...prev, outcomeDef.tamAd])])
    }

    const next = {
      ...state,
      kkd: nextKkd,
      tamamlananKartlar: [...new Set([...state.tamamlananKartlar, card.id])],
      tamamlananKazanimlar: card.kazanim_id
        ? [...new Set([...state.tamamlananKazanimlar, card.kazanim_id])]
        : state.tamamlananKazanimlar,
    }
    persist(next)
    setPhase('result')
  }

  const next = () => {
    if (result?.sonraki_id === 'tamamlandi') {
      const nextBadges = [...new Set([...state.rozetler, levelInfo.rozetId ?? 'dijital'])]
      const nextState = markDaily({
        ...state,
        digitalBadge: activeLevelId === 's1' ? true : state.digitalBadge,
        tamamlananSeviyeler: [...new Set([...state.tamamlananSeviyeler, activeLevelId])],
        rozetler: nextBadges,
      })
      persist(nextState)
      if (!forceOffline && activeLevelId === 's1') void recordCompletion('kritik')
      setPhase('summary')
      return
    }
    setCardId(result?.sonraki_id ?? levelInfo.cards[0].id)
    setResult(null)
    setMentor(false)
    setRewindNote(false)
    setSpeechFallbackNote(false)
    setPhase('play')
  }

  const restartAll = () => {
    const fresh: GameState = { ...initialState }
    persist(fresh)
    setActiveLevelId('s1')
    setCardId('kritik-01')
    setResult(null)
    setPhase('select')
  }

  const handleListen = () => {
    if (!isUnlocked) {
      unlockAudio()
    }
    const spoke = speakTurkish(card.usta_notu)
    setSpeechFallbackNote(!spoke)
  }

  if (phase === 'select') {
    return (
      <div className="phone-stage">
        <div className="phone">
          <CharacterSelect
            initialSelectedId={state.karakter}
            initialName={state.oyuncuAdi}
            juryMode={juryMode}
            onChoose={chooseCharacter}
            onSkip={skipForJury}
          />
        </div>
      </div>
    )
  }

  if (phase === 'menu') {
    return (
      <div className="phone-stage">
        <div className="phone">
          <CellMap
            state={effectiveState}
            forceOffline={forceOffline}
            displayName={displayName}
            onLogout={handleLogout}
            onSelectLevel={startLevel}
            onOpenGeneral={() => setPhase('general')}
            onChangeCharacter={() => setPhase('select')}
            onOpenBadges={() => setPhase('badges')}
          />
          {juryMode && (
            <button type="button" className="jury-reset" onClick={restartAll}>
              {uiText.cellMap.juryRestart}
            </button>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'general') {
    return (
      <div className="phone-stage">
        <div className="phone">
          <GeneralScenario
            state={state}
            persist={persist}
            onFinish={() => setPhase('menu')}
            onStop={stop}
          />
        </div>
      </div>
    )
  }

  if (phase === 'summary') {
    return (
      <div className="phone-stage">
        <div className="phone">
          <LevelSummary
            state={effectiveState}
            displayName={displayName}
            levelTitle={`${levelInfo.kod} · ${levelInfo.baslik}`}
            earnedOutcomes={
              sessionOutcomes.length > 0
                ? sessionOutcomes
                : levelsData.kazanimlar.slice(0, 3).map((k) => k.tamAd)
            }
            stopCount={sessionStops}
            mentorApproved={effectiveState.mentorApproved}
            onLogout={handleLogout}
            onToBadges={() => setPhase('badges')}
            onBackToMap={() => setPhase('menu')}
          />
        </div>
      </div>
    )
  }

  if (phase === 'badges') {
    return (
      <div className="phone-stage">
        <div className="phone">
          <BadgesScreen
            state={effectiveState}
            onLogout={handleLogout}
            onBack={() => setPhase('menu')}
          />
        </div>
      </div>
    )
  }

  const cardIdx = levelInfo.cards.indexOf(card) + 1
  const progressPct = Math.round((cardIdx / levelInfo.cards.length) * 100)

  return (
    <div className="phone-stage">
      <div className="phone">
        <ScreenShell>
          <header className="topbar">
            <span className="wordmark">{uiText.brand}</span>
            <div className="badge-stack">
              <span className="step-counter">
                {levelInfo.kod} · {cardIdx}/{levelInfo.cards.length}
              </span>
              {handleLogout && (
                <button type="button" className="logout-btn" onClick={handleLogout}>
                  <IconLogout size={14} />
                  {uiText.auth.logoutButton}
                </button>
              )}
            </div>
          </header>
          {handleLogout && <JuniorSteps activeStep={2} />}

          <div className="scenario-head">
            <div>
              <span className="eyebrow">
                {levelInfo.kod} · {levelInfo.baslik}
              </span>
              <h1>{card.tur === 'kontrol' ? 'Kontrol adımı' : card.tur === 'eylem' ? 'Müdahale adımı' : 'Karar adımı'}</h1>
            </div>
            <OperatorSilhouette silhouette={character.silhouette} kkd={state.kkd} size={68} />
          </div>

          <div className="progress" aria-label="İlerleme">
            <span style={{ width: `${progressPct}%` }} />
          </div>

          {phase === 'rewind' ? (
            <Rewind card={card} />
          ) : phase === 'result' && result ? (
            <Result card={card} result={result} mentor={mentor} onNext={next} />
          ) : (
            <>
              {levelInfo.variantNote && cardIdx === 1 && (
                <Card dark style={{ marginTop: 12 }}>
                  <p className="microcopy" style={{ margin: 0 }}>
                    {levelInfo.variantNote}
                  </p>
                </Card>
              )}
              {rewindNote && (
                <Card dark style={{ marginTop: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <IconAlert size={16} />
                    <strong>Usta</strong>
                  </div>
                  <p style={{ margin: 0 }}>
                    Güvenlik adımını atlamak riski büyütür. Şimdi aynı karara dikkatle tekrar bak.
                  </p>
                </Card>
              )}
              <ScenarioArt type={card.illustration} />
              <Card>
                <Badge>{card.tur}</Badge>
                <h2 style={{ fontSize: 21, margin: '12px 0 8px' }}>{card.baslik}</h2>
                <p>{card.durum}</p>
                {card.baski_mesaji && (
                  <div className="chat-bubble">
                    <span>Hat</span>
                    {card.baski_mesaji}
                  </div>
                )}
                {card.durma_kosulu && (
                  <p className="muted microcopy" style={{ marginTop: 10, marginBottom: 0 }}>
                    <strong>{uiText.play.stopConditionLabel}:</strong> {card.durma_kosulu}
                  </p>
                )}
                <small className="draft-label">{uiText.draftLabel}</small>
              </Card>
              <div className="decision-label">{uiText.play.decisionPrompt}</div>
              <div className="stack decision-list">
                {options.map((option) => (
                  <Button
                    key={option.metin}
                    variant={option.tip === 'yardim' ? 'safe' : 'primary'}
                    onClick={() => choose(option)}
                  >
                    {option.metin}
                  </Button>
                ))}
              </div>
            </>
          )}

          <div className="why">
            <strong>{uiText.play.whyLabel}</strong>
            <span>{card.neden_onemli}</span>
          </div>
          <div className="usta-note">
            <OperatorSilhouette silhouette={characters[0].silhouette} size={40} />
            <div className="usta-note-body">
              <strong>{uiText.play.masterNoteLabel}</strong>
              <span>{card.usta_notu}</span>
              <div className="audio-controls">
                {!isUnlocked ? (
                  <button type="button" className="button ghost audio-btn" onClick={() => unlockAudio()}>
                    <IconVolume size={16} />
                    {uiText.audio.unlock}
                  </button>
                ) : hasTrVoice ? (
                  <button type="button" className="button ghost audio-btn" onClick={handleListen}>
                    <IconVolume size={16} />
                    {uiText.audio.listen}
                  </button>
                ) : (
                  <span className="audio-status" role="status">
                    <IconCheck size={14} /> {uiText.audio.unlocked} · {uiText.audio.textFallback}
                  </span>
                )}
                {speechFallbackNote && (
                  <span className="audio-status" role="status">
                    {uiText.audio.textFallback}
                  </span>
                )}
              </div>
            </div>
          </div>

          <p className="microcopy muted">{uiText.play.noTimerNote}</p>
          <Button variant="ghost" onClick={() => setPhase('menu')}>
            {uiText.play.backToMap}
          </Button>
          <SafetyStop onStop={stop} />
          <div aria-live="polite">
            {stopMessage && (
              <div className="stop-toast" role="status">
                <IconStop size={14} />
                {uiText.play.stopToast}
              </div>
            )}
          </div>
        </ScreenShell>
      </div>
    </div>
  )
}

function Rewind({ card }: { card: GameCard }) {
  return (
    <div className="rewind-screen" role="alert" aria-live="assertive">
      <div className="rewind-tape" aria-hidden="true">
        &lt;&lt; GERİ
      </div>
      <div style={{ marginTop: 14 }}>
        <span className="danger-kicker">
          <IconAlert size={14} />
          {uiText.play.rewindKicker}
        </span>
      </div>
      <h2>
        {uiText.play.rewindTitleLine1}
        <br />
        {uiText.play.rewindTitleLine2}
      </h2>
      <p>{card.secenekler.find((option) => option.tip === 'yanlis')?.sonuc}</p>
      <div className="rewind-line" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <small>{uiText.play.rewindHint}</small>
    </div>
  )
}

function Result({
  card,
  result,
  mentor,
  onNext,
}: {
  card: GameCard
  result: GameOption
  mentor: boolean
  onNext: () => void
}) {
  return (
    <div className="result-view" role="status" aria-live="polite">
      <div className="result-icon" aria-hidden="true">
        <IconCheck size={24} />
      </div>
      <span className="eyebrow">
        {result.tip === 'yardim' ? uiText.play.resultHelpEyebrow : uiText.play.resultOkEyebrow}
      </span>
      <h2>{result.tip === 'yardim' ? uiText.play.resultHelpTitle : uiText.play.resultOkTitle}</h2>
      <p>{result.sonuc}</p>
      {mentor && (
        <Card dark>
          <div className="leader-row">
            <OperatorSilhouette silhouette={characters[1].silhouette} size={46} />
            <div>
              <strong>{uiText.play.leaderName}</strong>
              <span>{uiText.play.leaderNote}</span>
            </div>
          </div>
        </Card>
      )}
      <div className="result-detail">
        <strong>{uiText.play.whyLabel}</strong>
        <span>{card.neden_onemli}</span>
      </div>
      <Button variant="safe" onClick={onNext}>
        {uiText.play.nextStep}
      </Button>
    </div>
  )
}
