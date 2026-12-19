import { uiText } from '../content'

export function JuniorSteps({ activeStep }: { activeStep: 1 | 2 | 3 | 4 }) {
  const steps = uiText.juniorSteps

  return (
    <nav className="junior-steps" aria-label="Eğitim adımları">
      {steps.map((label, index) => {
        const stepNumber = index + 1
        const isCurrent = stepNumber === activeStep
        const isDone = stepNumber < activeStep
        return (
          <div
            key={label}
            className={`junior-step ${isCurrent ? 'is-active' : ''} ${isDone ? 'is-done' : ''}`}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className="junior-step-dot" aria-hidden="true">
              {stepNumber}
            </span>
            <span className="junior-step-label">{label}</span>
          </div>
        )
      })}
    </nav>
  )
}
