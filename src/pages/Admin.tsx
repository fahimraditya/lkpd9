import { useEffect, useState } from 'react'
import {
  getAppEra,
  setAppEra,
  listProfilesAdmin,
  setAdvisorSubjectsAdmin,
  listAllShowcasesAdmin,
  setShowcasePublished,
} from '../lib/api'
import type { AdminProfile, AppEraInfo, ShowcaseSlot } from '../lib/types'
import { initials } from '../lib/format'
import { SUBJECT_GROUPS } from '../lib/subjects'
import { useLang, type StrKey } from '../lib/lang'

const ALL_SUBJECTS = SUBJECT_GROUPS.flatMap((g) => g.subjects)
const SLOT_KEYS: Record<string, StrKey> = {
  utama: 'showcase.slotUtama',
  backup1: 'showcase.slotBackup1',
  backup2: 'showcase.slotBackup2',
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function Admin() {
  const { t } = useLang()
  const [profiles, setProfiles] = useState<AdminProfile[]>([])
  const [showcases, setShowcases] = useState<ShowcaseSlot[]>([])
  const [era, setEra] = useState<AppEraInfo | null>(null)
  const [eraChoice, setEraChoice] = useState('drafting')
  const [eraEnds, setEraEnds] = useState('')
  const [drafts, setDrafts] = useState<Record<string, string[]>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function refresh() {
    try {
      const [list, slots, eraInfo] = await Promise.all([
        listProfilesAdmin(),
        listAllShowcasesAdmin(),
        getAppEra(),
      ])
      setProfiles(list)
      setShowcases(slots)
      setEra(eraInfo)
      setEraChoice(eraInfo.era)
      setEraEnds(eraInfo.era_ends_at ?? '')
      setDrafts(
        Object.fromEntries(list.map((p) => [p.user_id, [...p.subjects]])),
      )
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  async function saveEra(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    try {
      setEra(await setAppEra(eraChoice, eraEnds || null))
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function saveSubjects(userId: string) {
    setBusy(true)
    try {
      setProfiles(await setAdvisorSubjectsAdmin(userId, drafts[userId] ?? []))
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function unpublish(slot: ShowcaseSlot) {
    setBusy(true)
    try {
      await setShowcasePublished(slot.subject, slot.slot, false, slot.advisor_id)
      setShowcases((current) =>
        current.map((s) => (s.id === slot.id ? { ...s, published: false } : s)),
      )
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  function toggleDraft(userId: string, subject: string) {
    setDrafts((current) => {
      const list = current[userId] ?? []
      return {
        ...current,
        [userId]: list.includes(subject)
          ? list.filter((s) => s !== subject)
          : [...list, subject],
      }
    })
  }

  return (
    <>
      <header className="page-head">
        <h1>{t('admin.title')}</h1>
      </header>
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <section className="card" aria-labelledby="admin-era">
        <h2 id="admin-era">{t('admin.eraTitle')}</h2>
        <form className="form" onSubmit={saveEra}>
          <label className="field">
            <span>{t('admin.eraTitle')}</span>
            <select value={eraChoice} onChange={(e) => setEraChoice(e.target.value)}>
              <option value="drafting">{t('era.drafting')}</option>
              <option value="supervisor">{t('era.supervisor')}</option>
              <option value="golden">{t('era.golden')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t('admin.eraEnds')}</span>
            <input
              type="date"
              value={eraEnds}
              onChange={(e) => setEraEnds(e.target.value)}
            />
          </label>
          <button className="button" type="submit" disabled={busy}>
            {t('admin.saveEra')}
          </button>
        </form>
        {era ? (
          <p className="hint">
            {t(era.era === 'drafting' ? 'era.drafting' : era.era === 'supervisor' ? 'era.supervisor' : 'era.golden')}
            {era.era_ends_at ? ` · ${era.era_ends_at}` : ''}
          </p>
        ) : null}
      </section>

      <section className="card" aria-labelledby="admin-advisors">
        <h2 id="admin-advisors">{t('admin.advisorsTitle')}</h2>
        <ul className="entity-list">
          {profiles.map((p) => (
            <li key={p.user_id} className="entity-card admin-profile-row">
              <span className="avatar" aria-hidden="true">
                {initials(p.display_name)}
              </span>
              <div className="entity-main">
                <p className="entity-name">{p.display_name}</p>
                <p className="hint">
                  {t('admin.email')}: {p.email} ·{' '}
                  {t('admin.publishedCount', { n: p.published_count })}
                </p>
                <div className="chip-row">
                  {ALL_SUBJECTS.map((subject) => {
                    const active = (drafts[p.user_id] ?? p.subjects).includes(subject)
                    return (
                      <button
                        key={subject}
                        type="button"
                        className="filter-chip"
                        aria-pressed={active}
                        onClick={() => toggleDraft(p.user_id, subject)}
                      >
                        {subject}
                      </button>
                    )
                  })}
                </div>
              </div>
              <button
                className="button"
                type="button"
                disabled={busy}
                onClick={() => saveSubjects(p.user_id)}
              >
                {t('admin.saveSubjects')}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="admin-showcases">
        <h2 id="admin-showcases">{t('showcase.manageTitle')}</h2>
        <ul className="entity-list">
          {showcases.map((s) => (
            <li key={s.id} className="entity-card">
              <div className="entity-main">
                <p className="entity-name">
                  {s.advisor_name} · {t(SLOT_KEYS[s.slot] ?? 'showcase.slotUtama')}
                </p>
                <p className="hint">
                  {s.subject} · {s.rq_title || '—'}
                </p>
              </div>
              {s.published ? (
                <button
                  className="text-link"
                  type="button"
                  disabled={busy}
                  onClick={() => unpublish(s)}
                >
                  {t('showcase.unpublish')}
                </button>
              ) : (
                <span className="hint">{t('showcase.draft')}</span>
              )}
            </li>
          ))}
          {showcases.length === 0 ? <li className="hint">{t('showcase.noFile')}</li> : null}
        </ul>
      </section>
    </>
  )
}
