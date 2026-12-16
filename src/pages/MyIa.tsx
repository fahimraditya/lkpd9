import { useEffect, useState } from 'react'
import { parseYear } from '../lib/validation'
import { sectionProgress } from '../lib/format'
import { subjectSelectionIssue } from '../lib/subjects'
import { SubjectPicker } from '../components/SubjectPicker'
import { getMyComments } from '../lib/api'
import type { AppState, FrameworkItem, FrameworkSection, Source, Milestone, ItemComment } from '../lib/types'
import type { Actions } from '../lib/actions'
import { BookIcon, EyeIcon, EyeOffIcon, LayersIcon } from '../components/icons'
import { useLang, type StrKey } from '../lib/lang'

interface Props {
  state: AppState
  tab: string | null
  actions: Actions
  busy?: boolean
  error?: string | null
}

const TABS: { id: string; labelKey: StrKey }[] = [
  { id: 'ringkasan', labelKey: 'myia.tabSummary' },
  { id: 'kerangka', labelKey: 'myia.tabFramework' },
  { id: 'sumber', labelKey: 'myia.tabSources' },
  { id: 'milestone', labelKey: 'myia.tabMilestones' },
]

export function MyIa({ state, tab, actions, busy = false, error = null }: Props) {
  const { t } = useLang()

  useEffect(() => {
    function openAllDetails() {
      document
        .querySelectorAll('details')
        .forEach((d) => ((d as HTMLDetailsElement).open = true))
    }
    window.addEventListener('beforeprint', openAllDetails)
    return () => window.removeEventListener('beforeprint', openAllDetails)
  }, [])
  const workspace = state.workspace

  if (busy && !workspace) {
    return <p className="hint" role="status" aria-live="polite">{t('myia.loading')}</p>
  }

  if (!workspace) {
    return (
      <section className="card" role="status">
        <h2>{t('myia.unavailableTitle')}</h2>
        <p className="notice-copy">{t('myia.unavailableCopy')}</p>
      </section>
    )
  }

  const selected = TABS.some((t) => t.id === tab) ? (tab as string) : 'ringkasan'
  const [activeTab, setActiveTab] = useState(selected)
  const [comments, setComments] = useState<ItemComment[]>([])
  const initialSubjects =
    workspace.subjects && workspace.subjects.length > 0
      ? workspace.subjects
      : workspace.subject === 'Belum diatur'
        ? []
        : [workspace.subject]
  const [subjects, setSubjects] = useState<string[]>(initialSubjects)
  const openComments = comments.filter((comment) => !comment.resolved).length

  useEffect(() => {
    let active = true
    getMyComments()
      .then((data) => {
        if (active) setComments(data)
      })
      .catch(() => {
        if (active) setComments([])
      })
    return () => {
      active = false
    }
  }, [workspace.id])

  useEffect(() => {
    setSubjects(
      workspace.subjects && workspace.subjects.length > 0
        ? workspace.subjects
        : workspace.subject === 'Belum diatur'
          ? []
          : [workspace.subject],
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(workspace.subjects ?? []).join('|'), workspace.subject])

  useEffect(() => {
    setActiveTab(selected)
  }, [selected])

  function saveSubject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (subjectSelectionIssue(subjects)) return
    actions.setSubjects(subjects)
  }

  function switchTab(id: string) {
    setActiveTab(id)
    window.history.replaceState(null, '', `#/my-ia/${id}`)
  }

  return (
    <>
      <header className="page-head">
        <h1>My IA</h1>
      </header>

      {busy ? <p className="hint" role="status" aria-live="polite">{t('myia.saving')}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="ia-head">
        <div>
          <h2 className="ia-title">
            {workspace.research_question || 'IA belum diberi judul'}
          </h2>
          <p className="ia-meta">
            {workspace.subjects && workspace.subjects.length > 0
              ? workspace.subjects.join(' · ')
              : workspace.subject}
            , {t('myia.updated')} {new Date(workspace.updated_at).toLocaleDateString('id-ID')}
          </p>
          <p className="ia-meta ia-stage">{t('myia.stageNow')}: {workspace.stage}.</p>
          {openComments > 0 ? (
            <button
              className="comment-alert"
              type="button"
              onClick={() => switchTab('kerangka')}
            >
              {t('myia.commentsAlert', { n: openComments })}
            </button>
          ) : null}
          <form className="subject-form is-block" onSubmit={saveSubject}>
            <span className="field-label">{t('myia.subjectLabel')}</span>
            <SubjectPicker value={subjects} onChange={setSubjects} />
            <button
              className="button"
              type="submit"
              disabled={!!subjectSelectionIssue(subjects)}
            >
              {t('myia.saveSubjects')}
            </button>
          </form>
        </div>
        <div className="ia-access">
          <button
            className="visibility"
            type="button"
            data-shared={state.profile.share_progress ? 'true' : 'false'}
            aria-pressed={state.profile.share_progress}
            onClick={() => actions.setShareProgress(!state.profile.share_progress)}
          >
            <span className="visibility-top">
              {state.profile.share_progress ? (
                <EyeIcon size={17} />
              ) : (
                <EyeOffIcon size={17} />
              )}
              <span className="visibility-label">{t('myia.visibleTo')}</span>
            </span>
            <span className="visibility-value">
              {state.profile.share_progress ? 'Leaderboard' : t('myia.onlyMe')}
            </span>
          </button>
          <p className="hint">{t('myia.visibilityHint')}</p>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Bagian My IA">
        {TABS.map((tabDef) => (
          <button
            key={tabDef.id}
            className="tab"
            type="button"
            role="tab"
            id={`tab-${tabDef.id}`}
            aria-controls={`panel-${tabDef.id}`}
            aria-selected={tabDef.id === activeTab}
            tabIndex={tabDef.id === activeTab ? 0 : -1}
            onClick={() => switchTab(tabDef.id)}
          >
            {t(tabDef.labelKey)}
          </button>
        ))}
      </div>

      <div className="tab-panel" hidden={activeTab !== 'ringkasan'}>
        <Ringkasan workspace={workspace} />
      </div>
      <div className="tab-panel" hidden={activeTab !== 'kerangka'}>
        <Kerangka workspace={workspace} actions={actions} comments={comments} />
      </div>
      <div className="tab-panel" hidden={activeTab !== 'sumber'}>
        <Sumber workspace={workspace} actions={actions} />
      </div>
      <div className="tab-panel" hidden={activeTab !== 'milestone'}>
        <MilestonePanel workspace={workspace} actions={actions} />
      </div>
    </>
  )
}

type TranslateFn = (
  key: StrKey,
  vars?: Record<string, string | number>,
) => string

function sectionStatusLabel(
  sp: { done: number; total: number; inProgress: boolean; isComplete: boolean },
  t: TranslateFn,
): string {
  if (sp.isComplete) return t('status.done')
  if (sp.done > 0) return t('myia.partsDone', { done: sp.done, total: sp.total })
  if (sp.inProgress) return t('status.in_progress')
  return t('status.todo')
}

function Ringkasan({ workspace }: { workspace: any }) {
  const { t } = useLang()
  if (!workspace) return null
  const sections = workspace.sections ?? []
  const events = workspace.events ?? []
  const mainArg = sections
    .flatMap((s: any) => s.items ?? [])
    .find((i: any) => i.item_key === 'main_argument')
  return (
    <>
      <div className="panel-section">
        <h3>{t('myia.rqTitle')}</h3>
        <p className="question">{workspace.research_question || t('myia.notFilled')}</p>
      </div>
      {mainArg?.content ? (
        <div className="panel-section">
          <h3>{t('myia.argDir')}</h3>
          <p>{mainArg.content}</p>
        </div>
      ) : null}
      <div className="panel-section">
        <h3>{t('myia.frameworkComplete')}</h3>
        <ul className="section-bars">
          {sections.map((s: any) => {
            const sp = sectionProgress(s)
            const pct = sp.total > 0 ? Math.round((sp.done / sp.total) * 100) : 0
            return (
              <li key={s.id}>
                <span className="section-bar-head">
                  <span>{s.title}</span>
                  <span className="hint">{sectionStatusLabel(sp, t)}</span>
                </span>
                <span
                  className="progress-track"
                  role="img"
                  aria-label={`${s.title}: ${sp.done} dari ${sp.total} selesai`}
                >
                  <span className="progress-fill" style={{ width: `${pct}%` }} />
                </span>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="panel-section">
        <h3>{t('myia.history')}</h3>
        <ul className="history">
          {events.map((event: any) => (
            <li key={event.id}>
              <time>{event.created_at.slice(0, 10)}</time>
              <span>{event.summary}</span>
            </li>
          ))}
          {events.length === 0 ? (
            <li className="empty-row">
              <span className="setting-icon" aria-hidden="true">
                <BookIcon size={18} />
              </span>
              <span>{t('myia.emptyEvents')}</span>
            </li>
          ) : null}
        </ul>
      </div>
    </>
  )
}

function Kerangka({
  workspace,
  actions,
  comments,
}: {
  workspace: any
  actions: Actions
  comments: ItemComment[]
}) {
  const { t } = useLang()
  return (
    <>
      <div className="panel-section">
        <div className="section-head">
          <h3>{t('myia.frameworkTitle')}</h3>
          <button
            className="text-link"
            type="button"
            onClick={() => window.print()}
          >
            {t('myia.printFramework')}
          </button>
        </div>
        <p className="panel-intro">{t('myia.frameworkIntro')}</p>
      </div>
      <div className="framework">
        {(workspace.sections ?? []).map((section: FrameworkSection, index: number) => {
          const sp = sectionProgress(section)
          return (
            <details key={section.id} open={index === 0}>
              <summary>
                <span className="fw-num">{section.position}</span>
                <span className="fw-title">{section.title}</span>
                <span className={`fw-state${sp.isComplete ? ' is-done' : sp.inProgress ? ' is-active' : ''}`}>
                  {sectionStatusLabel(sp, t)}
                </span>
                <span className="fw-plus" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="fw-body">
                <p>{section.description}</p>
                <ul className="parts">
                  {(section.items ?? []).map((item: FrameworkItem) => (
                    <li
                      key={item.id}
                      className={
                        item.status === 'done'
                          ? 'is-done'
                          : item.status === 'in_progress'
                            ? 'is-current'
                            : ''
                      }
                    >
                      <span>{item.title}</span>
                      <span className="part-state">{t(`status.${item.status}` as StrKey)}</span>
                    </li>
                  ))}
                </ul>
                <ItemEditor section={section} actions={actions} comments={comments} />
              </div>
            </details>
          )
        })}
      </div>
    </>
  )
}

function ItemEditor({
  section,
  actions,
  comments,
}: {
  section: FrameworkSection
  actions: Actions
  comments: ItemComment[]
}) {
  return (
    <div className="item-editors">
      {section.items.map((item) => (
        <ItemEditorRow key={item.id} item={item} actions={actions} comments={comments} />
      ))}
    </div>
  )
}

function ItemEditorRow({
  item,
  actions,
  comments,
}: {
  item: FrameworkItem
  actions: Actions
  comments: ItemComment[]
}) {
  const { lang, t } = useLang()
  const [content, setContent] = useState(item.content)
  const [status, setStatus] = useState(item.status)

  useEffect(() => {
    setContent(item.content)
    setStatus(item.status)
  }, [item.content, item.status])

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    actions.updateItem(item.id, content, status)
  }

  const itemComments = comments.filter((comment) => comment.item_id === item.id)

  return (
    <div className="item-editor-group">
      <form className="item-editor" onSubmit={save}>
        <label className="field">
          <span>{item.title}</span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={6000}
            rows={4}
          />
        </label>
        <label className="field">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as any)}>
            <option value="todo">{t('status.todo')}</option>
            <option value="in_progress">{t('status.in_progress')}</option>
            <option value="done">{t('status.done')}</option>
          </select>
        </label>
        <button className="button" type="submit">
          {t('myia.save')}
        </button>
      </form>
      {itemComments.length > 0 ? (
        <ul
          className="comment-list"
          aria-label={
            lang === 'id'
              ? `Komentar advisor untuk ${item.title}`
              : `Advisor comments on ${item.title}`
          }
        >
          {itemComments.map((comment) => (
            <li key={comment.id} className={comment.resolved ? 'is-done' : ''}>
              <p className="comment-meta">
                {comment.author_name} ·{' '}
                {new Date(comment.created_at).toLocaleDateString('id-ID')}
                {comment.resolved ? ` · ${t('myia.done')}` : ''}
              </p>
              <p className="comment-body">{comment.body}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

function Sumber({ workspace, actions }: { workspace: any; actions: Actions }) {
  const { t } = useLang()
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [year, setYear] = useState('')
  const [kind, setKind] = useState('book')
  const [status, setStatus] = useState('to_read')
  const [localError, setLocalError] = useState<string | null>(null)

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = parseYear(year)
    if (!parsed.ok) {
      setLocalError(parsed.message)
      return
    }
    if (!title.trim()) {
      setLocalError(t('myia.sourceTitleRequired'))
      return
    }
    setLocalError(null)
    actions.addSource(title.trim(), author.trim(), parsed.year, kind, status)
    setTitle('')
    setAuthor('')
    setYear('')
  }

  return (
    <>
      <div className="panel-section">
        <div className="section-head">
          <h3>{t('myia.tabSources')}</h3>
          <p className="card-meta">
            {t('myia.sourcesRecorded', { n: (workspace.sources ?? []).length })}
          </p>
        </div>
        <ul className="source-list">
          {(workspace.sources ?? []).map((source: Source) => (
            <li key={source.id}>
              <p className="source-title">{source.title}</p>
              <p className="source-meta">
                {source.author ? `${source.author}, ` : ''}
                {source.year ?? ''} {t(`source.kind.${source.kind}` as StrKey)}
              </p>
              <span className={`source-state${source.status === 'read' ? ' is-done' : ''}`}>
                {t(`source.status.${source.status}` as StrKey)}
              </span>
              <div className="source-actions">
                <select
                  value={source.status}
                  onChange={(e) => actions.setSourceStatus(source.id, e.target.value)}
                >
                  <option value="to_read">{t('source.status.to_read')}</option>
                  <option value="reading">{t('source.status.reading')}</option>
                  <option value="read">{t('source.status.read')}</option>
                </select>
                <button
                  className="text-link"
                  type="button"
                  onClick={() => actions.deleteSource(source.id)}
                >
                  {t('myia.delete')}
                </button>
              </div>
            </li>
          ))}
          {(workspace.sources ?? []).length === 0 ? (
            <li className="empty-row">
              <span className="setting-icon" aria-hidden="true">
                <BookIcon size={18} />
              </span>
              <span>{t('myia.emptySources')}</span>
            </li>
          ) : null}
        </ul>
      </div>

      <div className="panel-section">
        <h3>{t('myia.sourceAdd')}</h3>
        <form className="form" onSubmit={add}>
          <label className="field">
            <span>{t('myia.sourceTitle')}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="field">
            <span>{t('myia.sourceAuthor')}</span>
            <input value={author} onChange={(e) => setAuthor(e.target.value)} />
          </label>
          <label className="field">
            <span>{t('myia.sourceYear')}</span>
            <input value={year} onChange={(e) => setYear(e.target.value)} />
          </label>
          <label className="field">
            <span>{t('myia.sourceKind')}</span>
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="book">{t('source.kind.book')}</option>
              <option value="article">{t('source.kind.article')}</option>
              <option value="journal">{t('source.kind.journal')}</option>
              <option value="web">{t('source.kind.web')}</option>
              <option value="other">{t('source.kind.other')}</option>
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="to_read">{t('source.status.to_read')}</option>
              <option value="reading">{t('source.status.reading')}</option>
              <option value="read">{t('source.status.read')}</option>
            </select>
          </label>
          {localError ? <p className="form-error">{localError}</p> : null}
          <button className="button" type="submit">
            {t('myia.addSource')}
          </button>
        </form>
      </div>
    </>
  )
}

function MilestonePanel({ workspace, actions }: { workspace: any; actions: Actions }) {
  const { t } = useLang()
  const [title, setTitle] = useState('')
  const [dueOn, setDueOn] = useState('')

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    actions.addMilestone(title.trim(), dueOn || null)
    setTitle('')
    setDueOn('')
  }

  return (
    <>
      <div className="panel-section">
        <div className="section-head">
          <h3>Milestone</h3>
        </div>
        <ol className="timeline">
          {(workspace.milestones ?? []).map((m: Milestone) => (
            <li key={m.id} className={m.status === 'done' ? 'is-done' : ''}>
              <time className="t-date">
                {m.due_on ? m.due_on.slice(0, 10) : t('myia.noDate')}
              </time>
              <span className="t-marker" aria-hidden="true" />
              <div className="t-body">
                <p className="t-title">{m.title}</p>
                <p className="t-note">{m.status === 'done' ? t('myia.done') : t('myia.notYet')}</p>
                <div className="milestone-actions">
                  <label>
                    <input
                      type="checkbox"
                      checked={m.status === 'done'}
                      onChange={(e) => actions.setMilestoneDone(m.id, e.target.checked)}
                    />{' '}
                    {t('myia.done')}
                  </label>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => actions.deleteMilestone(m.id)}
                  >
                    {t('myia.delete')}
                  </button>
                </div>
              </div>
            </li>
          ))}
          {(workspace.milestones ?? []).length === 0 ? (
            <li className="empty-row">
              <span className="setting-icon" aria-hidden="true">
                <LayersIcon size={18} />
              </span>
              <span>{t('myia.emptyMilestones')}</span>
            </li>
          ) : null}
        </ol>
      </div>

      <div className="panel-section">
        <h3>{t('myia.milestoneAdd')}</h3>
        <form className="form" onSubmit={add}>
          <label className="field">
            <span>{t('myia.sourceTitle')}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </label>
          <label className="field">
            <span>{t('myia.milestoneDate')}</span>
            <input type="date" value={dueOn} onChange={(e) => setDueOn(e.target.value)} />
          </label>
          <button className="button" type="submit">
            {t('myia.addMilestone')}
          </button>
        </form>
      </div>
    </>
  )
}