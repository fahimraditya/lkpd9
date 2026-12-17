import {
  formatDayMonth,
  greetingForNow,
  firstName,
  sectionProgress,
  deadlineNote,
} from '../lib/format'
import { useLang } from '../lib/lang'
import { EraBanner } from '../components/EraBanner'
import { useEffect, useState } from 'react'
import { getActivity7d } from '../lib/api'
import type { ActivityDay } from '../lib/types'
import type { AppState } from '../lib/types'
import type { Actions } from '../lib/actions'
import {
  BookIcon,
  EyeIcon,
  EyeOffIcon,
  LayersIcon,
  LockIcon,
  TrophyIcon,
} from '../components/icons'

interface Props {
  state: AppState
  actions: Actions
  busy?: boolean
  error?: string | null
}

export function Dashboard({ state, actions, busy = false, error = null }: Props) {
  const { lang, t } = useLang()
  const [activity, setActivity] = useState<ActivityDay[]>([])

  useEffect(() => {
    let active = true
    getActivity7d()
      .then((days) => {
        if (active) setActivity(days)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])
  const workspace = state.workspace

  function greeting(): string {
    if (lang === 'id') return greetingForNow()
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Jakarta',
      }).format(new Date()),
    )
    if (hour < 11) return t('dash.greet.morning')
    if (hour < 15) return t('dash.greet.afternoon')
    if (hour < 18) return t('dash.greet.evening')
    return t('dash.greet.night')
  }

  if (busy && !workspace) {
    return <p className="hint" role="status" aria-live="polite">{t('dash.loading')}</p>
  }

  if (!workspace) {
    return (
      <section className="card" role="status">
        <h2>{t('dash.unavailableTitle')}</h2>
        <p className="notice-copy">{t('dash.unavailableCopy')}</p>
      </section>
    )
  }

  const progress = workspace.progress ?? {
    overall: 0,
    framework_percent: 0,
    sources_percent: 0,
    sources_read: 0,
    source_target: 5,
    completed_required: 0,
    total_required: 9,
  }
  const circumference = 2 * Math.PI * 40
  const offset = circumference * (1 - progress.overall / 100)

  const next = workspace.next_action ?? {
    kind: 'review' as const,
    title: 'Lanjutkan IA',
    copy: 'Buka My IA untuk mengisi kerangka dan sumber.',
    cta_label: 'Buka My IA',
    href: '#/my-ia',
  }
  const deadline = workspace.nearest_deadline
  const sections = workspace.sections ?? []
  const milestones = workspace.milestones ?? []
  const events = workspace.events ?? []

  return (
    <>
      <header className="page-head">
        <h1>
          {greeting()}, {firstName(state.profile.display_name)}.
        </h1>
        <p className="page-sub">{t('dash.focus')}: {workspace.stage.toLowerCase()}.</p>
      </header>

      <EraBanner />

      {busy ? <p className="hint" role="status" aria-live="polite">{t('dash.saving')}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <section className="action-band" aria-labelledby="next-action">
        <div className="action-main">
          <p className="action-kicker">{t('dash.next')}</p>
          <h2 id="next-action">{next.title}</h2>
          <p className="action-copy">{next.copy}</p>
          <a className="button button-gold" href={next.href}>
            {next.cta_label}
          </a>
        </div>
        <div className="action-deadline">
          {deadline ? (
            <>
              <p className="deadline-label">{deadline.title}</p>
              <p className="deadline-date">{formatDayMonth(deadline.due_on)}</p>
              <p className="deadline-note">{deadlineNote(deadline.due_on)}</p>
            </>
          ) : (
            <>
              <p className="deadline-label">{t('dash.deadline')}</p>
              <p className="deadline-date">-</p>
              <p className="deadline-note">{t('dash.noDeadline')}</p>
            </>
          )}
        </div>
      </section>


      <div className="dashboard-grid">
        <div className="stack">
          <section className="card" aria-labelledby="progress-title">
            <div className="card-head">
              <h2 id="progress-title">{t('dash.progressTitle')}</h2>
              <a className="text-link" href="#/my-ia">
                {t('dash.viewMyIa')}
              </a>
            </div>
            <div className="progress">
              <div className="ring-wrap">
                <svg className="ring" viewBox="0 0 96 96" role="img" aria-label={`Progres IA ${progress.overall} persen`}>
                  <circle className="ring-track" cx="48" cy="48" r="40" />
                  <circle
                    className="ring-value"
                    cx="48"
                    cy="48"
                    r="40"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                  />
                </svg>
                <span className="ring-label" aria-hidden="true">
                  {progress.overall}%
                </span>
              </div>
              <ul className="progress-list">
                {sections.map((section) => {
                  const sp = sectionProgress(section)
                  const pct = sp.total > 0 ? Math.round((sp.done / sp.total) * 100) : 0
                  return (
                    <li key={section.id}>
                      <span className="p-key">{section.title}</span>
                      <span className={`p-val${sp.isComplete ? ' is-done' : ''}`}>{sp.label}</span>
                      <span
                        className="progress-track p-track"
                        role="img"
                        aria-label={`${section.title}: ${sp.done} dari ${sp.total} selesai`}
                      >
                        <span className="progress-fill" style={{ width: `${pct}%` }} />
                      </span>
                    </li>
                  )
                })}
                <li>
                  <span className="p-key">{t('dash.sources')}</span>
                  <span className="p-val">
                    {progress.sources_read} dari {progress.source_target}
                  </span>
                  <span
                    className="progress-track p-track"
                    role="img"
                    aria-label={`Sumber terbaca: ${progress.sources_read} dari ${progress.source_target}`}
                  >
                    <span
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, Math.round((progress.sources_read / Math.max(1, progress.source_target)) * 100))}%`,
                      }}
                    />
                  </span>
                </li>
              </ul>
            </div>
          </section>

          <section className="card" aria-labelledby="milestones-title">
            <div className="card-head">
              <h2 id="milestones-title">{t('dash.milestones')}</h2>
              <p className="card-meta" aria-live="polite">
                {t('dash.doneSummary', {
                  done: milestones.filter((m) => m.status === 'done').length,
                  total: milestones.length,
                })}
              </p>
            </div>
            <ul className="milestones">
              {milestones.map((milestone) => (
                <li key={milestone.id} className={milestone.status === 'done' ? 'is-done' : ''}>
                  <label className="milestone">
                    <span className="m-date">
                      {milestone.due_on ? formatDayMonth(milestone.due_on) : 'Tanpa tanggal'}
                    </span>
                    <span className="m-body">
                      <span className="m-title">{milestone.title}</span>
                      <span className="m-note">
                        {milestone.status === 'done' ? 'Selesai' : 'Belum'}
                      </span>
                    </span>
                    <input
                      className="m-check"
                      type="checkbox"
                      checked={milestone.status === 'done'}
                      aria-label={`Tandai ${milestone.title} selesai`}
                      onChange={(event) =>
                        actions.setMilestoneDone(milestone.id, event.target.checked)
                      }
                    />
                  </label>
                </li>
              ))}
              {milestones.length === 0 ? (
                <li className="empty-row">
                  <span className="setting-icon" aria-hidden="true">
                    <LayersIcon size={18} />
                  </span>
                  <span>{t('dash.emptyMilestones')}</span>
                </li>
              ) : null}
            </ul>
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="private-title">
            <div className="card-head">
              <h2 id="private-title" className="setting-title">
                <span className="setting-icon" aria-hidden="true">
                  <LockIcon size={18} />
                </span>
                {t('dash.privateTitle')}
              </h2>
            </div>
            <p className="notice-copy">{t('dash.privateCopy')}</p>
          </section>

          <section className="card" aria-labelledby="share-title">
            <div className="card-head">
              <h2 id="share-title" className="setting-title">
                <span className="setting-icon" aria-hidden="true">
                  <TrophyIcon size={18} />
                </span>
                {t('dash.shareTitle')}
              </h2>
            </div>
            <p className="notice-copy">{t('dash.shareCopy')}</p>
            <button
              className="button"
              type="button"
              onClick={() => actions.setShareProgress(!state.profile.share_progress)}
            >
              {state.profile.share_progress ? (
                <EyeOffIcon size={17} />
              ) : (
                <EyeIcon size={17} />
              )}
              {state.profile.share_progress ? t('dash.shareOff') : t('dash.shareOn')}
            </button>
          </section>

          <section className="card" aria-labelledby="activity-title">
            <div className="card-head">
              <h2 id="activity-title">{t('dash.activityTitle')}</h2>
            </div>
            {activity.length === 0 ? (
              <p className="hint">{t('dash.activityEmpty')}</p>
            ) : (
              <div
                className="activity-bars"
                role="img"
                aria-label={t('dash.activityTitle')}
              >
                {activity.map((day, index) => {
                  const max = Math.max(1, ...activity.map((d) => d.count))
                  const px = Math.max(4, Math.round((day.count / max) * 56))
                  const isToday = index === activity.length - 1
                  const label = new Date(`${day.date}T12:00:00`).toLocaleDateString(
                    lang === 'en' ? 'en-US' : 'id-ID',
                    { weekday: 'short' },
                  )
                  return (
                    <div
                      key={day.date}
                      className={`activity-col${isToday ? ' is-today' : ''}`}
                    >
                      <span className="activity-count">
                        {day.count > 0 ? day.count : ' '}
                      </span>
                      <div
                        className="activity-bar"
                        style={{ height: `${px}px` }}
                        title={`${day.date}: ${day.count}`}
                      />
                      <span className="activity-day">{label}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="events-title">
            <div className="card-head">
              <h2 id="events-title" className="setting-title">
                <span className="setting-icon" aria-hidden="true">
                  <BookIcon size={18} />
                </span>
                {t('dash.history')}
              </h2>
            </div>
            <ul className="history">
              {events.map((event) => (
                <li key={event.id}>
                  <time>{formatDayMonth(event.created_at.slice(0, 10))}</time>
                  <span>{event.summary}</span>
                </li>
              ))}
              {events.length === 0 ? (
                <li className="empty-row">
                  <span className="setting-icon" aria-hidden="true">
                    <BookIcon size={18} />
                  </span>
                  <span>{t('dash.emptyEvents')}</span>
                </li>
              ) : null}
            </ul>
          </section>
        </div>
      </div>
    </>
  )
}


