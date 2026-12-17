import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { signInWithGoogle } from '../lib/api'
import { useLang } from '../lib/lang'
import { SUBJECT_BACKGROUNDS } from '../lib/subjects'
import {
  BookIcon,
  GoogleIcon,
  LayersIcon,
  TrophyIcon,
  UsersIcon,
} from './icons'
import { DotHands } from './DotHands'
import { CursorTrail } from './CursorTrail'

gsap.registerPlugin(useGSAP)

const PILL_SUBJECTS = [
  'History',
  'Biology',
  'Global Politics',
  'Computer Science',
] as const

const GLYPHS =
  'ᚠ ᚢ ᚦ ᚨ ᚱ ᚲ ᚷ ᚹ ᚺ ᚾ ᛁ ᛃ ᛇ ᛈ ᛉ ᛊ ᛏ ᛒ ᛖ ᛗ ᛚ ᛜ ᛞ ᛟ'

const PARTICLES: Array<{
  left: string
  top: string
  size: number
  dur: number
  delay: number
}> = [
  { left: '16%', top: '66%', size: 4, dur: 9, delay: 0 },
  { left: '24%', top: '78%', size: 3, dur: 11, delay: -3 },
  { left: '33%', top: '58%', size: 2, dur: 8, delay: -5 },
  { left: '68%', top: '62%', size: 3, dur: 10, delay: -2 },
  { left: '76%', top: '74%', size: 4, dur: 9, delay: -6 },
  { left: '84%', top: '56%', size: 2, dur: 12, delay: -4 },
  { left: '42%', top: '82%', size: 3, dur: 10, delay: -1 },
  { left: '58%', top: '84%', size: 2, dur: 8, delay: -7 },
  { left: '12%', top: '40%', size: 2, dur: 11, delay: -8 },
  { left: '88%', top: '38%', size: 3, dur: 9, delay: -5 },
  { left: '38%', top: '30%', size: 2, dur: 12, delay: -2 },
  { left: '63%', top: '28%', size: 3, dur: 10, delay: -9 },
]

// object-position tuned for the wide 220x92 pill crop (not the tile crop).
const PILL_POS: Record<string, string> = {
  History: '50% 50%',
  Biology: '50% 52%',
  'Global Politics': '50% 45%',
  'Computer Science': '50% 42%',
}

// Pre-cropped derivative for History (Acropolis centered for the pill shape);
// the tile keeps using the full SUBJECT_BACKGROUNDS image.
const PILL_SOURCES: Partial<Record<string, string>> = {
  History: '/subjects/history-pill.jpg',
}

export function LoginScreen() {
  const { lang, setLang, t } = useLang()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pillIndex, setPillIndex] = useState(0)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const openRef = useRef<(() => void) | null>(null)
  const openedRef = useRef(false)
  const [introDone, setIntroDone] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(
      () => setPillIndex((i) => (i + 1) % PILL_SUBJECTS.length),
      4000,
    )
    return () => window.clearInterval(id)
  }, [])

  useGSAP(
    (_context, contextSafe) => {
      if (
        typeof window === 'undefined' ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return
      }
      gsap.set('.intro-seal', { xPercent: -50, yPercent: -50 })
      gsap.set('.seal-halo', { autoAlpha: 0, scale: 0.75 })
      gsap.from('.intro-seal', {
        autoAlpha: 0,
        y: 12,
        duration: 1.1,
        ease: 'power2.out',
      })
      const rise =
        '.login-hero-logo, .login-hero h1, .login-fullname, .login-tagline, .login-subline, .google-btn, .login-hint'
      gsap.set(rise, { autoAlpha: 0, y: 16 })
      gsap.set(
        '.login-pill, .login-fan, .login-feature, .login-foot, .login-lang, .dot-hands-canvas',
        {
          autoAlpha: 0,
        },
      )

      const heroTl = gsap
        .timeline({ paused: true })
        .to(rise, {
          autoAlpha: 1,
          y: 0,
          duration: 1.15,
          ease: 'power2.out',
          stagger: 0.13,
        })
        .to(
          '.dot-hands-canvas',
          { autoAlpha: 1, duration: 1.8, ease: 'power1.out' },
          0.2,
        )
        .to(
          '.login-pill, .login-fan',
          { autoAlpha: 1, duration: 1.1, ease: 'power2.out' },
          0.55,
        )
        .to(
          '.login-feature',
          { autoAlpha: 1, duration: 1, stagger: 0.14, ease: 'power2.out' },
          0.85,
        )
        .to('.login-lang', { autoAlpha: 1, duration: 0.9 }, 1)
        .to('.login-foot', { autoAlpha: 1, duration: 1 }, 1.25)

      const doorTl = gsap
        .timeline({
          paused: true,
          onComplete: () => setIntroDone(true),
        })
        .to('.intro-wordmark, .intro-fullname, .intro-cue', {
          autoAlpha: 0,
          y: -12,
          duration: 0.55,
          ease: 'power2.in',
        })
        .to(
          '.seal-disc',
          { rotation: 180, scale: 1.05, duration: 0.95, ease: 'power2.inOut' },
          0,
        )
        .to(
          '.seal-halo',
          {
            autoAlpha: 0.75,
            scale: 1.55,
            duration: 0.95,
            ease: 'power2.out',
          },
          0,
        )
        .to(
          '.seal-disc',
          { autoAlpha: 0, scale: 0.94, duration: 0.5, ease: 'power2.in' },
          0.95,
        )
        .to('.seal-halo', { autoAlpha: 0, duration: 0.5 }, 0.95)
        .to('.seal-rings', { autoAlpha: 0, duration: 0.5 }, 0.95)
        .to('.seal-wrap', { autoAlpha: 0, duration: 0.5 }, 0.95)
        .to(
          '.intro-fog, .intro-particles, .intro-rays, .seal-glow',
          { autoAlpha: 0, duration: 0.8, ease: 'power1.out' },
          0.4,
        )
        .to(
          '.intro-frame',
          { autoAlpha: 0, duration: 0.7, ease: 'power1.out' },
          0.75,
        )
        .to(
          '.intro-door-left',
          { xPercent: -101, duration: 1.9, ease: 'power3.inOut' },
          0.85,
        )
        .to(
          '.intro-door-right',
          { xPercent: 101, duration: 2.05, ease: 'power3.inOut' },
          0.85,
        )
        .call(() => heroTl.play(), undefined, 1.35)

      if (!contextSafe) return
      openRef.current = contextSafe(() => {
        if (openedRef.current) return
        openedRef.current = true
        doorTl.play()
      })
    },
    { scope: rootRef },
  )

  useEffect(() => {
    if (introDone) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const trigger = () => openRef.current?.()
    const onKey = (event: KeyboardEvent) => {
      if (['Enter', ' ', 'ArrowDown', 'PageDown'].includes(event.key)) {
        trigger()
      }
    }
    window.addEventListener('wheel', trigger, { passive: true })
    window.addEventListener('touchmove', trigger, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('wheel', trigger)
      window.removeEventListener('touchmove', trigger)
      window.removeEventListener('keydown', onKey)
    }
  }, [introDone])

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

  function handleGoogleHover(event: React.MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    event.currentTarget.style.setProperty('--mx', `${(x / rect.width) * 100}%`)
    event.currentTarget.style.setProperty('--my', `${(y / rect.height) * 100}%`)
    const dist = Math.hypot(x - rect.width / 2, y - rect.height / 2)
    const glow = Math.max(0, 1 - dist / 180)
    event.currentTarget.style.setProperty('--glow', glow.toFixed(2))
  }

  function resetGoogleGlow(event: React.MouseEvent<HTMLButtonElement>) {
    event.currentTarget.style.setProperty('--glow', '0')
  }

  function handleFanProximity(event: React.MouseEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const dist = Math.hypot(event.clientX - rect.left - 160, event.clientY - (rect.bottom - 170))
    const fan = Math.max(0, 1 - dist / 460)
    event.currentTarget.style.setProperty('--fan', fan.toFixed(2))
  }

  const features = [
    {
      Icon: BookIcon,
      title: t('login.featFrameworkTitle'),
      desc: t('login.featFrameworkDesc'),
    },
    {
      Icon: LayersIcon,
      title: t('login.featSubjectsTitle'),
      desc: t('login.featSubjectsDesc'),
    },
    {
      Icon: UsersIcon,
      title: t('login.featAdvisorTitle'),
      desc: t('login.featAdvisorDesc'),
    },
    {
      Icon: TrophyIcon,
      title: t('login.featDeadlineTitle'),
      desc: t('login.featDeadlineDesc'),
    },
  ]

  return (
    <div
      className="login-screen login-landing"
      ref={rootRef}
      onMouseMove={handleFanProximity}
    >
      {!introDone && (
        <div
          className="login-intro"
          role="button"
          tabIndex={0}
          aria-label={t('login.introCue')}
          onClick={() => openRef.current?.()}
        >
          <div className="intro-door intro-door-left" aria-hidden="true" />
          <div className="intro-door intro-door-right" aria-hidden="true" />
          <div className="intro-frame" aria-hidden="true">
            <span className="intro-arch" />
            <span className="intro-steps">
              <i />
              <i />
              <i />
            </span>
          </div>
          <div className="intro-fog" aria-hidden="true">
            <span className="fog fog-left" />
            <span className="fog fog-right" />
            <span className="fog fog-bottom" />
          </div>
          <div className="intro-particles" aria-hidden="true">
            {PARTICLES.map((p, i) => (
              <span
                key={i}
                className="particle"
                style={
                  {
                    left: p.left,
                    top: p.top,
                    width: p.size,
                    height: p.size,
                    '--dur': `${p.dur}s`,
                    '--delay': `${p.delay}s`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
          <div className="intro-seal" aria-hidden="true">
            <span className="seal-wrap">
              <span className="seal-glow" />
              <span className="intro-rays" />
              <span className="seal-halo" />
              <svg className="seal-rings" viewBox="0 0 300 300" aria-hidden="true">
                <circle className="ring-outer" cx="150" cy="150" r="146" />
                <circle className="ring-radial" cx="150" cy="150" r="136" />
                <g className="ring-glyphs">
                  <path
                    id="seal-glyph-circle"
                    d="M150,22 a128,128 0 1,1 -0.01,0"
                    fill="none"
                  />
                  <text>
                    <textPath href="#seal-glyph-circle" textLength={800}>
                      {GLYPHS}
                    </textPath>
                  </text>
                </g>
                <circle className="ring-ticks" cx="150" cy="150" r="112" />
              </svg>
              <span className="seal-disc">
                <span className="seal-disc-inner">
                  <img src="/logo-lkpd9.png" alt="" />
                </span>
              </span>
            </span>
            <span className="intro-wordmark">LKPD9</span>
            <span className="intro-fullname">Lembaga Kelancaran PD 09</span>
            <span className="intro-cue">
              <span className="intro-cue-rule">
                <span className="intro-cue-line" />
                <span className="intro-cue-diamond" />
                <span className="intro-cue-line" />
              </span>
              {t('login.introCue')}
              <span className="intro-cue-chevron" />
            </span>
          </div>
        </div>
      )}

      <div className="login-pill" aria-hidden="true">
        {PILL_SUBJECTS.map((name, i) => (
          <img
            key={name}
            src={PILL_SOURCES[name] ?? SUBJECT_BACKGROUNDS[name].image}
            alt=""
            className={i === pillIndex ? 'is-active' : undefined}
            style={{ objectPosition: PILL_POS[name] }}
          />
        ))}
        <span className="pill-chip">{PILL_SUBJECTS[pillIndex]}</span>
      </div>

      <div className="login-fan" aria-hidden="true">
        <div className="fan-card fan-subject">
          <img
            src={SUBJECT_BACKGROUNDS.History.image}
            alt=""
            style={{ objectPosition: SUBJECT_BACKGROUNDS.History.pos }}
          />
          <span className="fan-subject-label">
            <strong>History</strong>
            <small>Group 3</small>
          </span>
        </div>
        <div className="fan-card fan-progress">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <circle className="fan-ring-track" cx="20" cy="20" r="16" />
            <circle
              className="fan-ring-value"
              cx="20"
              cy="20"
              r="16"
              pathLength={100}
              strokeDasharray="57 100"
            />
          </svg>
          <span>
            <strong>{t('login.cardProgress')}</strong>
            <small>57%</small>
          </span>
        </div>
        <div className="fan-card fan-comment">
          <span className="fan-avatar">
            <UsersIcon size={13} />
          </span>
          <p>{t('login.cardComment')}</p>
          <small>{t('login.cardAdvisor')}</small>
        </div>
      </div>

      <DotHands />

      <div className="lang-switch login-lang" role="group" aria-label="Bahasa / Language">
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

      <main className="login-hero">
        <img src="/logo-lkpd9.png" alt="" className="login-hero-logo" />
        <h1>LKPD9</h1>
        <p className="login-fullname">
          Lembaga Kelancaran
          <br />
          PD 09
        </p>
        <p className="login-tagline">{t('login.tagline')}</p>
        <p className="login-subline">{t('login.sub')}</p>

        <button
          className="google-btn"
          type="button"
          onClick={handleLogin}
          onMouseMove={handleGoogleHover}
          onMouseLeave={resetGoogleGlow}
          disabled={busy}
        >
          <GoogleIcon size={20} />
          {busy ? t('login.busy') : t('login.button')}
        </button>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        <p className="hint login-hint">{t('login.hint')}</p>
      </main>

      <section className="login-features" aria-label="Fitur LKPD9">
        {features.map(({ Icon, title, desc }) => (
          <div key={title} className="login-feature">
            <span className="setting-icon" aria-hidden="true">
              <Icon size={19} />
            </span>
            <h2>{title}</h2>
            <p>{desc}</p>
          </div>
        ))}
      </section>

      <footer className="login-foot">
        {t('login.foot')}
        <nav className="login-legal" aria-label="Legal">
          <a href="/privacy/">{t('login.privacyLink')}</a>
          <span aria-hidden="true">·</span>
          <a href="/terms/">{t('login.termsLink')}</a>
        </nav>
      </footer>

      <CursorTrail />
    </div>
  )
}
