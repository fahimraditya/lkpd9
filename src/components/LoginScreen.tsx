import { useState } from 'react'
import { signInWithGoogle } from '../lib/api'
import { useLang } from '../lib/lang'
import { SUBJECT_ACCENTS, SUBJECT_GROUPS } from '../lib/subjects'
import { SUBJECT_ICONS } from './icons'

export function LoginScreen() {
  const { lang, setLang, t } = useLang()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleLogin() {
    setBusy(true)
    setError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setBusy(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="card login-card login-split">
        <div className="login-visual" aria-hidden="true">
          <svg
            className="login-contours"
            viewBox="0 0 420 420"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <g fill="none" stroke="#fff" strokeWidth="1.2">
              <ellipse cx="400" cy="30" rx="90" ry="62" opacity="0.28" transform="rotate(-14 400 30)" />
              <ellipse cx="400" cy="30" rx="150" ry="108" opacity="0.18" transform="rotate(-14 400 30)" />
              <ellipse cx="400" cy="30" rx="215" ry="158" opacity="0.12" transform="rotate(-14 400 30)" />
              <ellipse cx="30" cy="410" rx="110" ry="76" opacity="0.2" transform="rotate(10 30 410)" />
              <ellipse cx="30" cy="410" rx="180" ry="126" opacity="0.11" transform="rotate(10 30 410)" />
            </g>
          </svg>
          <img src="/logo-lkpd9.png" alt="" className="login-logo-lg" />
          <p className="login-visual-title">{t('login.tagline')}</p>
          <div className="login-icons">
            {SUBJECT_GROUPS.flatMap((group) =>
              group.subjects.map((name) => {
                const Icon = SUBJECT_ICONS[name]
                return Icon ? (
                  <span
                    key={name}
                    className="subject-tile-icon login-icon-chip"
                    data-group={group.group}
                    title={name}
                    style={
                      {
                        '--subject-accent': SUBJECT_ACCENTS[name],
                      } as React.CSSProperties
                    }
                  >
                    <Icon size={20} />
                  </span>
                ) : null
              }),
            )}
          </div>
          <p className="login-visual-sub">{t('login.visualSub')}</p>
        </div>

        <div className="login-form">
          <div className="lang-switch" role="group" aria-label="Bahasa / Language">
            <button
              type="button"
              aria-pressed={lang === 'id'}
              onClick={() => setLang('id')}
            >
              ID
            </button>
            <button
              type="button"
              aria-pressed={lang === 'en'}
              onClick={() => setLang('en')}
            >
              EN
            </button>
          </div>
          <img src="/logo-lkpd9.png" alt="LKPD9" className="login-logo" />
          <h1>LKPD9</h1>
          <p className="login-fullname">
            Lembaga Kelancaran
            <br />
            PD 09
          </p>
          <p className="page-sub">{t('login.sub')}</p>
          <button className="button" type="button" onClick={handleLogin} disabled={busy}>
            {busy ? t('login.busy') : t('login.button')}
          </button>
          {error ? <p className="form-error">{error}</p> : null}
          <p className="hint">{t('login.hint')}</p>
        </div>
      </div>
    </div>
  )
}
