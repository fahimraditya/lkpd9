import { useEffect, useMemo, useState } from 'react'
import { getActiveUsers, getLeaderboard, getTopAdvisors } from '../lib/api'
import { SUBJECT_GROUPS } from '../lib/subjects'
import { initials } from '../lib/format'
import { LayersIcon, TrophyIcon, UsersIcon } from '../components/icons'
import { useLang, type StrKey } from '../lib/lang'
import type {
  ActiveUserRow,
  LeaderboardRow,
  TopAdvisorRow,
} from '../lib/types'

export type LeaderboardCategory = 'progress' | 'advisors' | 'active'

interface Entry {
  key: string
  name: string
  chips: string[]
  metric: number
  metricLabel: StrKey
  overall: number
  detail: string
}

const ALL_SUBJECTS = SUBJECT_GROUPS.flatMap((group) => group.subjects)

const CATEGORIES: { id: LeaderboardCategory; labelKey: StrKey }[] = [
  { id: 'progress', labelKey: 'lb.catProgress' },
  { id: 'advisors', labelKey: 'lb.catAdvisors' },
  { id: 'active', labelKey: 'lb.catActive' },
]

const DEFAULT_SORT: Record<LeaderboardCategory, string> = {
  progress: 'overall-desc',
  advisors: 'helped-desc',
  active: 'events-desc',
}

const SORT_OPTIONS: Record<LeaderboardCategory, { id: string; labelKey: StrKey }[]> = {
  progress: [
    { id: 'overall-desc', labelKey: 'lb.sortProgressOverall' },
    { id: 'name', labelKey: 'lb.sortName' },
    { id: 'completed-desc', labelKey: 'lb.sortCompleted' },
  ],
  advisors: [
    { id: 'helped-desc', labelKey: 'lb.sortHelped' },
    { id: 'overall-desc', labelKey: 'lb.sortOverall' },
    { id: 'name', labelKey: 'lb.sortName' },
  ],
  active: [
    { id: 'events-desc', labelKey: 'lb.sortEvents' },
    { id: 'overall-desc', labelKey: 'lb.sortProgressOverall' },
    { id: 'name', labelKey: 'lb.sortName' },
  ],
}

export function matchesSubject(chips: string[], subject: string): boolean {
  return subject === '' || chips.includes(subject)
}

function byName(a: { display_name: string }, b: { display_name: string }) {
  return a.display_name.localeCompare(b.display_name, 'id-ID')
}

export function sortProgressRows(
  rows: LeaderboardRow[],
  sort: string,
): LeaderboardRow[] {
  const copy = [...rows]
  if (sort === 'name') return copy.sort(byName)
  if (sort === 'completed-desc')
    return copy.sort(
      (a, b) => b.completed_required - a.completed_required || byName(a, b),
    )
  return copy.sort((a, b) => b.overall - a.overall || byName(a, b))
}

export function sortAdvisorRows(
  rows: TopAdvisorRow[],
  sort: string,
): TopAdvisorRow[] {
  const copy = [...rows]
  if (sort === 'name') return copy.sort(byName)
  if (sort === 'overall-desc')
    return copy.sort((a, b) => b.overall - a.overall || byName(a, b))
  return copy.sort(
    (a, b) =>
      b.students_helped - a.students_helped || b.overall - a.overall || byName(a, b),
  )
}

export function sortActiveRows(
  rows: ActiveUserRow[],
  sort: string,
): ActiveUserRow[] {
  const copy = [...rows]
  if (sort === 'name') return copy.sort(byName)
  if (sort === 'overall-desc')
    return copy.sort((a, b) => b.overall - a.overall || byName(a, b))
  return copy.sort(
    (a, b) =>
      b.active_events_30d - a.active_events_30d ||
      b.overall - a.overall ||
      byName(a, b),
  )
}

type Translate = (key: StrKey, vars?: Record<string, string | number>) => string

function progressEntry(row: LeaderboardRow, index: number, t: Translate): Entry {
  return {
    key: `progress-${index}-${row.display_name}`,
    name: row.display_name,
    chips: row.subjects?.length ? row.subjects : [row.subject],
    metric: row.overall,
    metricLabel: 'lb.metricPercent',
    overall: row.overall,
    detail: t('lb.sectionsDone', {
      done: row.completed_required,
      total: row.total_required,
    }),
  }
}

function advisorEntry(row: TopAdvisorRow, index: number, t: Translate): Entry {
  return {
    key: `advisor-${index}-${row.display_name}`,
    name: row.display_name,
    chips: row.advisor_subject ? [row.advisor_subject] : [],
    metric: row.students_helped,
    metricLabel: 'lb.metricHelped',
    overall: row.overall,
    detail: row.bio ? `“${row.bio}”` : t('lb.advisorFallback'),
  }
}

function activeEntry(row: ActiveUserRow, index: number, t: Translate): Entry {
  return {
    key: `active-${index}-${row.display_name}`,
    name: row.display_name,
    chips: row.subjects?.length ? row.subjects : [row.subject],
    metric: row.active_events_30d,
    metricLabel: 'lb.metricActive',
    overall: row.overall,
    detail: `${row.overall}${t('lb.metricPercent')} · ${t('lb.sectionsDone', {
      done: row.completed_required,
      total: row.total_required,
    })}`,
  }
}

export function Leaderboard() {
  const { t } = useLang()
  const [category, setCategory] = useState<LeaderboardCategory>('progress')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [sortKey, setSortKey] = useState(DEFAULT_SORT.progress)
  const [progress, setProgress] = useState<LeaderboardRow[]>([])
  const [advisors, setAdvisors] = useState<TopAdvisorRow[]>([])
  const [active, setActive] = useState<ActiveUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [p, a, ac] = await Promise.all([
        getLeaderboard(),
        getTopAdvisors(null),
        getActiveUsers(null),
      ])
      setProgress(p)
      setAdvisors(a)
      setActive(ac)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function switchCategory(id: LeaderboardCategory) {
    setCategory(id)
    setSortKey(DEFAULT_SORT[id])
  }

  const entries = useMemo<Entry[]>(() => {
    if (category === 'advisors') {
      return sortAdvisorRows(
        advisors.filter((r) => matchesSubject([r.advisor_subject], subjectFilter)),
        sortKey,
      ).map((row, i) => advisorEntry(row, i, t))
    }
    if (category === 'active') {
      return sortActiveRows(
        active.filter((r) =>
          matchesSubject(r.subjects?.length ? r.subjects : [r.subject], subjectFilter),
        ),
        sortKey,
      ).map((row, i) => activeEntry(row, i, t))
    }
    return sortProgressRows(
      progress.filter((r) =>
        matchesSubject(r.subjects?.length ? r.subjects : [r.subject], subjectFilter),
      ),
      sortKey,
    ).map((row, i) => progressEntry(row, i, t))
  }, [category, advisors, active, progress, subjectFilter, sortKey, t])

  const podium = entries.slice(0, 3)
  const rest = entries.slice(3)

  return (
    <>
      <header className="page-head">
        <h1>Leaderboard</h1>
        <p className="page-sub">{t('lb.sub')}</p>
      </header>

      <div className="tabs" role="tablist" aria-label="Kategori leaderboard">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className="tab"
            type="button"
            role="tab"
            aria-selected={category === c.id}
            tabIndex={category === c.id ? 0 : -1}
            onClick={() => switchCategory(c.id)}
          >
            {t(c.labelKey)}
          </button>
        ))}
      </div>

      <div className="filter-toolbar" role="group" aria-label="Filter dan urutan">
        <div className="filter-chips">
          <button
            className="filter-chip"
            type="button"
            aria-pressed={subjectFilter === ''}
            onClick={() => setSubjectFilter('')}
          >
            {t('lb.allSubjects')}
          </button>
          {ALL_SUBJECTS.map((name) => (
            <button
              key={name}
              className="filter-chip"
              type="button"
              aria-pressed={subjectFilter === name}
              onClick={() => setSubjectFilter(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <label className="field sort-field">
          <span>{t('lb.sort')}</span>
          <select value={sortKey} onChange={(e) => setSortKey(e.target.value)}>
            {SORT_OPTIONS[category].map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.labelKey)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading ? (
        <section className="card" aria-label="Memuat leaderboard">
          <p className="hint" role="status">
            {t('lb.loading')}
          </p>
          <div className="podium-grid" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton-wrap podium-skeleton">
                <span className="skeleton-bar is-wide" />
                <span className="skeleton-bar" />
                <span className="skeleton-bar is-short" />
              </div>
            ))}
          </div>
          <div className="skeleton-wrap lb-skeleton" aria-hidden="true">
            <span className="skeleton-bar is-wide" />
            <span className="skeleton-bar" />
            <span className="skeleton-bar is-short" />
          </div>
        </section>
      ) : error ? (
        <section className="card empty-state" role="alert">
          <span className="empty-icon">
            <TrophyIcon size={26} />
          </span>
          <h2>{t('lb.errorTitle')}</h2>
          <p className="notice-copy">{error}</p>
          <button className="button" type="button" onClick={load}>
            {t('lb.tryAgain')}
          </button>
        </section>
      ) : entries.length === 0 ? (
        subjectFilter ? (
          <section className="card empty-state" role="status">
            <span className="empty-icon">
              <LayersIcon size={26} />
            </span>
            <h2>{t('lb.filteredTitle', { subject: subjectFilter })}</h2>
            <p className="notice-copy">{t('lb.filteredCopy')}</p>
            <button
              className="button"
              type="button"
              onClick={() => setSubjectFilter('')}
            >
              {t('lb.resetFilter')}
            </button>
          </section>
        ) : category === 'advisors' ? (
          <section className="card empty-state" role="status">
            <span className="empty-illustration" aria-hidden="true">
              <span className="empty-icon">
                <UsersIcon size={26} />
              </span>
              <span className="empty-mini is-left">
                <TrophyIcon size={16} />
              </span>
              <span className="empty-mini is-right">
                <LayersIcon size={16} />
              </span>
            </span>
            <h2>{t('lb.emptyAdvisorsTitle')}</h2>
            <p className="notice-copy">{t('lb.emptyAdvisorsCopy')}</p>
            <a className="button" href="#/advisor">
              {t('lb.emptyAdvisorsCta')}
            </a>
          </section>
        ) : (
          <section className="card empty-state" role="status">
            <span className="empty-illustration" aria-hidden="true">
              <span className="empty-icon">
                <TrophyIcon size={26} />
              </span>
              <span className="empty-mini is-left">
                <UsersIcon size={16} />
              </span>
              <span className="empty-mini is-right">
                <LayersIcon size={16} />
              </span>
            </span>
            <h2>{t('lb.emptyTitle')}</h2>
            <p className="notice-copy">{t('lb.emptyCopy')}</p>
            <a className="button" href="#/settings">
              {t('lb.emptyCta')}
            </a>
          </section>
        )
      ) : (
        <>
          {podium.length > 0 ? (
            <div className="podium-grid" aria-label="Tiga teratas">
              {podium.map((entry, i) => (
                <article
                  key={entry.key}
                  className="podium-card"
                  data-rank={i + 1}
                >
                  <span
                    className={`rank-badge podium-rank${i === 0 ? ' is-1' : ''}`}
                    aria-label={`Peringkat ${i + 1}`}
                  >
                    {i + 1}
                  </span>
                  <span className="avatar podium-avatar" aria-hidden="true">
                    {initials(entry.name)}
                  </span>
                  <p className="entity-name">{entry.name}</p>
                  {entry.chips.length > 0 ? (
                    <span className="chip-row podium-chips">
                      {entry.chips.slice(0, 3).map((name) => (
                        <span key={name} className="subject-chip">
                          {name}
                        </span>
                      ))}
                      {entry.chips.length > 3 ? (
                        <span className="subject-chip">
                          +{entry.chips.length - 3}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                  <p className="podium-metric">
                    {entry.metric}
                    <span className="podium-metric-label">
                      {' '}
                      {t(entry.metricLabel)}
                    </span>
                  </p>
                  <span
                    className="progress-track"
                    role="img"
                    aria-label={`Progres ${entry.overall}%`}
                  >
                    <span
                      className="progress-fill"
                      style={{ width: `${entry.overall}%` }}
                    />
                  </span>
                  <p className="hint">{entry.detail}</p>
                </article>
              ))}
            </div>
          ) : null}

          {rest.length > 0 ? (
            <ul className="entity-list" aria-label="Peringkat berikutnya">
              {rest.map((entry, i) => (
                <li key={entry.key} className="entity-card">
                  <span
                    className="rank-badge"
                    aria-label={`Peringkat ${i + 4}`}
                  >
                    {i + 4}
                  </span>
                  <span className="avatar" aria-hidden="true">
                    {initials(entry.name)}
                  </span>
                  <div className="entity-main">
                    <p className="entity-name">{entry.name}</p>
                    {entry.chips.length > 0 ? (
                      <span className="chip-row">
                        {entry.chips.slice(0, 3).map((name) => (
                          <span key={name} className="subject-chip">
                            {name}
                          </span>
                        ))}
                        {entry.chips.length > 3 ? (
                          <span className="subject-chip">
                            +{entry.chips.length - 3}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                    <p className="hint">{entry.detail}</p>
                  </div>
                  <span className="row-metric">
                    <strong>
                      {entry.metric}
                      {entry.metricLabel === 'lb.metricPercent' ? '%' : ''}
                    </strong>
                    <span className="hint">{t(entry.metricLabel)}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </>
  )
}
