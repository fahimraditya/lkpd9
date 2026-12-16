import { useEffect, useState } from 'react'
import { SUBJECT_GROUPS, subjectSelectionIssue } from '../lib/subjects'
import { SubjectPicker } from '../components/SubjectPicker'
import {
  applyColorScheme,
  storedColorScheme,
  systemPrefersDark,
  type ColorSchemePref,
} from '../lib/theme'
import type { AppState } from '../lib/types'
import type { Actions } from '../lib/actions'
import { EyeIcon, EyeOffIcon, LogoutIcon, SlidersIcon, UsersIcon } from '../components/icons'
import { useLang, type Lang } from '../lib/lang'
import { initials } from '../lib/format'

interface Props {
  state: AppState
  actions: Actions
  email?: string
  advisorEligible?: boolean
}

const ALL_SUBJECTS = SUBJECT_GROUPS.flatMap((group) => group.subjects)

export function Settings({ state, actions, email, advisorEligible = false }: Props) {
  const { lang, setLang, t } = useLang()
  const profile = state.profile
  const workspace = state.workspace
  const [scheme, setScheme] = useState<ColorSchemePref>(storedColorScheme)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)
  const [subjects, setSubjects] = useState<string[]>(
    workspace && workspace.subjects && workspace.subjects.length > 0
      ? workspace.subjects
      : workspace && workspace.subject !== 'Belum diatur'
        ? [workspace.subject]
        : [],
  )
  const [bio, setBio] = useState(profile.advisor_bio)
  const [advisorSubject, setAdvisorSubject] = useState(profile.advisor_subject)

  useEffect(() => {
    setBio(profile.advisor_bio)
  }, [profile.advisor_bio])

  useEffect(() => {
    setAdvisorSubject(profile.advisor_subject)
  }, [profile.advisor_subject])

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    function onChange(event: MediaQueryListEvent) {
      setSystemDark(event.matches)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === 'color-scheme') setScheme(storedColorScheme())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  function pickScheme(value: ColorSchemePref) {
    setScheme(value)
    applyColorScheme(value)
  }

  function saveSubject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (subjectSelectionIssue(subjects)) return
    actions.setSubjects(subjects)
  }

  async function toggleAdvisor(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await actions.setAdvisorOptIn(!profile.is_advisor, bio, advisorSubject)
  }

  const systemLabel = systemDark ? t('theme.systemNowDark') : t('theme.systemNowLight')

  return (
    <>
      <header className="page-head">
        <h1>{t('settings.title')}</h1>
        <p className="page-sub">{t('settings.sub')}</p>
      </header>

      <section className="card" aria-labelledby="setting-profil">
        <h2 id="setting-profil" className="setting-title">
          <span className="setting-icon" aria-hidden="true">
            {initials(profile.display_name)}
          </span>
          {t('settings.profile')}
        </h2>
        <dl className="setting-list">
          <div>
            <dt>{t('settings.name')}</dt>
            <dd>{profile.is_advisor ? 'Advisor' : profile.display_name || '—'}</dd>
          </div>
          <div>
            <dt>{t('settings.role')}</dt>
            <dd>
              {profile.is_advisor
                ? `Advisor${profile.advisor_subject ? ` · ${profile.advisor_subject}` : ''}`
                : t('role.student')}
            </dd>
          </div>
          {email ? (
            <div>
              <dt>Email</dt>
              <dd>{email}</dd>
            </div>
          ) : null}
          {profile.is_advisor && profile.advisor_bio ? (
            <div>
              <dt>{t('settings.bioAdvisor')}</dt>
              <dd>{profile.advisor_bio}</dd>
            </div>
          ) : null}
        </dl>
        <p className="hint">{t('settings.profileHint')}</p>
      </section>

      <section className="card" aria-labelledby="setting-tampilan">
        <h2 id="setting-tampilan" className="setting-title">
          <span className="setting-icon" aria-hidden="true">
            <SlidersIcon size={18} />
          </span>
          {t('settings.appearance')}
        </h2>
        <fieldset className="theme-options">
          <legend>{t('settings.theme')}</legend>
          {(
            [
              ['system', systemLabel],
              ['light', t('theme.light')],
              ['dark', t('theme.dark')],
            ] as [ColorSchemePref, string][]
          ).map(([value, label]) => (
            <label key={value} className="theme-option">
              <input
                type="radio"
                name="color-scheme"
                value={value}
                checked={scheme === value}
                onChange={() => pickScheme(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="hint">{t('settings.themeHint')}</p>
        <fieldset className="theme-options">
          <legend>{t('settings.language')}</legend>
          {(
            [
              ['id', 'Bahasa Indonesia'],
              ['en', 'English'],
            ] as [Lang, string][]
          ).map(([value, label]) => (
            <label key={value} className="theme-option">
              <input
                type="radio"
                name="language"
                value={value}
                checked={lang === value}
                onChange={() => setLang(value)}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        <p className="hint">{t('settings.languageHint')}</p>
      </section>

      <section className="card" aria-labelledby="setting-privasi">
        <h2 id="setting-privasi" className="setting-title">
          <span className="setting-icon" aria-hidden="true">
            {profile.share_progress ? <EyeIcon size={18} /> : <EyeOffIcon size={18} />}
          </span>
          {t('settings.privacy')}
        </h2>
        <div className="setting-row">
          <span className="setting-icon" aria-hidden="true">
            {profile.share_progress ? <EyeIcon size={19} /> : <EyeOffIcon size={19} />}
          </span>
          <div className="setting-row-text">
            <p className="setting-name">{t('settings.shareName')}</p>
            <p className="hint">{t('settings.shareDesc')}</p>
          </div>
          <button
            className="switch"
            type="button"
            role="switch"
            aria-checked={profile.share_progress}
            aria-label={t('settings.shareName')}
            onClick={() => actions.setShareProgress(!profile.share_progress)}
          >
            <span className="switch-knob" aria-hidden="true" />
          </button>
        </div>
      </section>

      <section className="card" aria-labelledby="setting-subject">
        <h2 id="setting-subject">{t('settings.subjectTitle')}</h2>
        <p className="hint">{t('settings.subjectDesc')}</p>
        <form className="subject-form is-block" onSubmit={saveSubject}>
          <SubjectPicker value={subjects} onChange={setSubjects} />
          <button
            className="button"
            type="submit"
            disabled={!!subjectSelectionIssue(subjects)}
          >
            {t('settings.saveSubjects')}
          </button>
        </form>
      </section>

      <section className="card" aria-labelledby="setting-advisor">
        <h2 id="setting-advisor" className="setting-title">
          <span className="setting-icon" aria-hidden="true">
            <UsersIcon size={18} />
          </span>
          Advisor
        </h2>
        <p className="notice-copy">
          {profile.is_advisor
            ? t('settings.advisorActive', {
                subject: profile.advisor_subject
                  ? lang === 'id'
                    ? ` untuk ${profile.advisor_subject}`
                    : ` for ${profile.advisor_subject}`
                  : '',
              })
            : advisorEligible
              ? t('settings.advisorEligible')
              : t('settings.advisorInactive')}
        </p>
        <form className="form" onSubmit={toggleAdvisor}>
          <label className="field">
            <span>{t('settings.bioLabel')}</span>
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder={t('settings.bioPlaceholder')}
              maxLength={300}
            />
          </label>
          <label className="field">
            <span>{t('settings.advisorSubjectLabel')}</span>
            <select
              value={advisorSubject}
              onChange={(e) => setAdvisorSubject(e.target.value)}
              required
            >
              <option value="" disabled>
                {t('settings.pickSubject')}
              </option>
              {ALL_SUBJECTS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <button className="button" type="submit">
            {profile.is_advisor ? t('settings.deactivate') : t('settings.activate')}
          </button>
        </form>
        {profile.is_advisor ? (
          <p>
            <a className="text-link" href="#/advisor">
              {t('settings.openClientPage')}
            </a>
          </p>
        ) : null}
      </section>

      <section className="card" aria-labelledby="setting-sesi">
        <h2 id="setting-sesi">{t('settings.sessionTitle')}</h2>
        <p className="notice-copy">{t('settings.sessionCopy')}</p>
        <button
          className="logout-button"
          type="button"
          onClick={() => actions.signOut()}
        >
          <LogoutIcon size={17} /> {t('menu.logout')}
        </button>
      </section>
    </>
  )
}
