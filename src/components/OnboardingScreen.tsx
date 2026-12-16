import { useEffect, useState } from 'react'
import { validateDisplayName } from '../lib/validation'
import { useLang } from '../lib/lang'

interface Props {
  suggestedName: string
  busy: boolean
  error: string | null
  onSubmit: (name: string) => void
}

export function OnboardingScreen({ suggestedName, busy, error, onSubmit }: Props) {
  const { t } = useLang()
  const [name, setName] = useState(suggestedName)
  const [localError, setLocalError] = useState<string | null>(null)

  useEffect(() => {
    setName(suggestedName)
  }, [suggestedName])

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const result = validateDisplayName(name)
    if (!result.ok) {
      setLocalError(result.message)
      return
    }
    setLocalError(null)
    onSubmit(result.name)
  }

  return (
    <div className="onboarding-screen">
      <div className="card onboarding-card">
        <h1>{t('onboarding.title')}</h1>
        <p className="page-sub">{t('onboarding.sub')}</p>
        <form onSubmit={submit} className="form">
          <label className="field">
            <span>{t('onboarding.label')}</span>
            <input
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
              autoComplete="name"
              required
            />
          </label>
          {localError ? <p className="form-error">{localError}</p> : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button className="button" type="submit" disabled={busy}>
            {busy ? t('onboarding.saving') : t('onboarding.button')}
          </button>
        </form>
      </div>
    </div>
  )
}