import { type FormEvent, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { uiText } from '../content'
import {
  type AuthRole,
  authenticate,
  loadSession,
  saveSession,
} from '../lib/auth'
import { IconAlert, IconShieldCheck, IconUser } from '../components/Icons'
import { Badge, Button, Card, ScreenShell } from '../components/ui'

export function Login() {
  const navigate = useNavigate()
  const existingSession = loadSession()
  const t = uiText.auth

  const [selectedRole, setSelectedRole] = useState<AuthRole | null>(null)
  const [fullName, setFullName] = useState('')
  const [employeeCode, setEmployeeCode] = useState('')
  const [pin, setPin] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (existingSession) {
    return (
      <Navigate
        to={existingSession.role === 'mentor' ? '/mentor-panel' : '/demo'}
        replace
      />
    )
  }

  const clearFields = () => {
    setFullName('')
    setEmployeeCode('')
    setPin('')
    setUsername('')
    setPassword('')
    setError(null)
  }

  const selectRole = (role: AuthRole | null) => {
    clearFields()
    setSelectedRole(role)
  }

  const isSubmitDisabled =
    selectedRole === 'junior'
      ? !fullName.trim() || !employeeCode.trim() || !pin.trim()
      : !username.trim() || !password.trim()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedRole) return
    setError(null)

    const result =
      selectedRole === 'junior'
        ? authenticate('junior', { fullName, employeeCode, pin })
        : authenticate('mentor', { username, password })

    if (!result.ok) {
      setError(result.error)
      return
    }

    saveSession(result.session)
    navigate(result.session.role === 'mentor' ? '/mentor-panel' : '/demo', {
      replace: true,
    })
  }

  if (!selectedRole) {
    return (
      <div className="phone-stage">
        <div className="phone">
          <ScreenShell>
            <header className="topbar">
              <span className="wordmark">{uiText.brand}</span>
              <Badge>{t.rolePrompt}</Badge>
            </header>

            <div className="demo-copy auth-step-intro">
              <span className="eyebrow">{t.eyebrow}</span>
              <h1>{t.welcomeTitle}</h1>
              <p className="muted">{t.welcomeBody}</p>
            </div>

            <div className="stack auth-role-stack" role="group" aria-label={t.rolePrompt}>
              <button
                type="button"
                className="auth-role-card auth-role-card-lg"
                onClick={() => selectRole('junior')}
              >
                <span className="auth-role-icon" aria-hidden="true">
                  <IconUser size={24} />
                </span>
                <span className="auth-role-copy">
                  <strong>{t.juniorCardTitle}</strong>
                  <small>{t.juniorCardDesc}</small>
                </span>
              </button>

              <button
                type="button"
                className="auth-role-card auth-role-card-lg"
                onClick={() => selectRole('mentor')}
              >
                <span className="auth-role-icon" aria-hidden="true">
                  <IconShieldCheck size={24} />
                </span>
                <span className="auth-role-copy">
                  <strong>{t.mentorCardTitle}</strong>
                  <small>{t.mentorCardDesc}</small>
                </span>
              </button>
            </div>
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
            <Badge className="is-accent">
              {selectedRole === 'junior' ? t.juniorBadge : t.mentorBadge}
            </Badge>
          </header>

          <button
            type="button"
            className="auth-back-link"
            onClick={() => selectRole(null)}
          >
            {t.backToRoles}
          </button>

          <div className="demo-copy">
            <h1>
              {selectedRole === 'junior' ? t.juniorCardTitle : t.mentorCardTitle}
            </h1>
            <p className="muted">
              {selectedRole === 'junior' ? t.formBodyJunior : t.formBodyMentor}
            </p>
          </div>

          <Card className="auth-form-card">
            <form
              key={selectedRole}
              onSubmit={handleSubmit}
              autoComplete="off"
              noValidate
            >
              {selectedRole === 'junior' ? (
                <>
                  <label className="field-label" htmlFor="junior-full-name">
                    {t.fullNameLabel}
                  </label>
                  <input
                    id="junior-full-name"
                    name="juniorFullName"
                    className="name-input"
                    type="text"
                    autoComplete="off"
                    value={fullName}
                    onChange={(event) => {
                      setFullName(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={t.fullNamePlaceholder}
                  />

                  <label className="field-label" htmlFor="junior-employee-code">
                    {t.employeeCodeLabel}
                  </label>
                  <input
                    id="junior-employee-code"
                    name="juniorEmployeeCode"
                    className="name-input mono"
                    type="text"
                    autoComplete="off"
                    value={employeeCode}
                    onChange={(event) => {
                      setEmployeeCode(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={t.employeeCodePlaceholder}
                  />

                  <label className="field-label" htmlFor="junior-pin">
                    {t.pinLabel}
                  </label>
                  <input
                    id="junior-pin"
                    name="juniorPin"
                    className="name-input mono"
                    type="password"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={pin}
                    onChange={(event) => {
                      setPin(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={t.pinPlaceholder}
                  />
                </>
              ) : (
                <>
                  <label className="field-label" htmlFor="mentor-username">
                    {t.usernameLabel}
                  </label>
                  <input
                    id="mentor-username"
                    name="mentorUsername"
                    className="name-input"
                    type="email"
                    autoComplete="off"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={t.usernamePlaceholder}
                  />

                  <label className="field-label" htmlFor="mentor-password">
                    {t.passwordLabel}
                  </label>
                  <input
                    id="mentor-password"
                    name="mentorPassword"
                    className="name-input"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={t.passwordPlaceholder}
                  />
                </>
              )}

              {error && (
                <div className="auth-error" role="alert">
                  <IconAlert size={16} />
                  <span>{error}</span>
                </div>
              )}

              <Button type="submit" disabled={isSubmitDisabled}>
                {t.submitButton}
              </Button>
            </form>
          </Card>
        </ScreenShell>
      </div>
    </div>
  )
}
