import { useEffect, useState } from 'react'
import {
  getAdvisorStudents,
  listAdvisorConsultations,
  getConsultation,
  replyConsultation,
  getStudentWorkspace,
  addItemComment,
  setCommentResolved,
} from '../lib/api'
import { initials } from '../lib/format'
import { useLang, type StrKey } from '../lib/lang'
import type {
  Consultation,
  AdvisorStudent,
  ItemComment,
  StudentState,
} from '../lib/types'
import { UsersIcon } from '../components/icons'

// Clients who need attention first: most open comments, then most recent.
export function sortClientsByNeed(
  students: AdvisorStudent[],
): AdvisorStudent[] {
  return [...students].sort(
    (a, b) =>
      b.open_comments - a.open_comments ||
      b.updated_at.localeCompare(a.updated_at),
  )
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function AdvisorStudents() {
  const { t } = useLang()
  const [students, setStudents] = useState<AdvisorStudent[]>([])
  const [consults, setConsults] = useState<Consultation[]>([])
  const [selected, setSelected] = useState<Consultation | null>(null)
  const [draft, setDraft] = useState('')
  const [view, setView] = useState<StudentState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    getAdvisorStudents()
      .then((data) => {
        if (active) setStudents(sortClientsByNeed(data))
      })
      .catch((err) => {
        if (active) setError(errorMessage(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    listAdvisorConsultations()
      .then((list) => {
        if (active) setConsults(list)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  async function openStudent(studentId: string) {
    setError(null)
    try {
      setView(await getStudentWorkspace(studentId))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function comment(itemId: string, body: string) {
    try {
      const comments = await addItemComment(itemId, body)
      setView((current) => (current ? { ...current, comments } : current))
      setStudents(sortClientsByNeed(await getAdvisorStudents()))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function openConsult(consultation: Consultation) {
    try {
      setSelected(await getConsultation(consultation.id))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault()
    if (!selected || !draft.trim()) return
    try {
      const updated = await replyConsultation(selected.id, draft.trim())
      setSelected(updated)
      setDraft('')
      setConsults((current) =>
        current.map((c) => (c.id === updated.id ? updated : c)),
      )
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  function consultStatusLabel(status: string): string {
    if (status === 'answered') return t('consult.statusAnswered')
    if (status === 'closed') return t('consult.statusClosed')
    return t('consult.statusOpen')
  }

  async function resolve(commentId: string, resolved: boolean) {
    try {
      const comments = await setCommentResolved(commentId, resolved)
      setView((current) => (current ? { ...current, comments } : current))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  if (loading) return <p className="hint" role="status">{t('students.loading')}</p>

  return (
    <>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>{t('consult.tabInbox')}</h2>
        {consults.length === 0 ? (
          <div className="empty-row">
            <span className="setting-icon" aria-hidden="true">
              <UsersIcon size={18} />
            </span>
            <span>{t('consult.emptyInbox')}</span>
          </div>
        ) : (
          <ul className="entity-list">
            {consults.map((c) => (
              <li key={c.id} className="entity-card">
                <span className="avatar" aria-hidden="true">
                  {initials(c.mentee_name)}
                </span>
                <div className="entity-main">
                  <p className="entity-name">{c.topic ?? c.message}</p>
                  <p className="hint">
                    {c.mentee_name} · {c.subject}
                  </p>
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => openConsult(c)}
                  >
                    {t('advisor.openChat')}
                  </button>
                </div>
                <span className={`status-pill is-${c.status}`}>
                  {consultStatusLabel(c.status)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {selected ? (
          <div style={{ marginTop: 16 }}>
            <ul className="history">
              <li>
                <time>{selected.mentee_name}</time>
                <span>{selected.message}</span>
              </li>
              {selected.replies.map((m) => (
                <li key={m.id}>
                  <time>{m.sender_name}</time>
                  <span>{m.body}</span>
                </li>
              ))}
            </ul>
            {selected.status !== 'closed' ? (
              <form className="form" onSubmit={sendReply} style={{ marginTop: 12 }}>
                <label className="field">
                  <span>{t('consult.sendReply')}</span>
                  <input
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={t('consult.replyPlaceholder')}
                    required
                  />
                </label>
                <button className="button" type="submit">
                  {t('consult.sendReply')}
                </button>
              </form>
            ) : null}
          </div>
        ) : null}
      </section>
      <section className="card">
        <h2>{t('students.title')}</h2>
        <ul className="entity-list">
          {students.map((student) => (
            <li key={student.user_id}>
              <button
                className="entity-card"
                type="button"
                onClick={() => openStudent(student.user_id)}
              >
                <span className="avatar" aria-hidden="true">
                  {initials(student.display_name)}
                </span>
                <span className="entity-main">
                  <span className="entity-name">{student.display_name}</span>
                  {student.subjects && student.subjects.length > 0 ? (
                    <span className="chip-row">
                      {student.subjects.slice(0, 3).map((name) => (
                        <span key={name} className="subject-chip">
                          {name}
                        </span>
                      ))}
                      {student.subjects.length > 3 ? (
                        <span className="subject-chip">
                          +{student.subjects.length - 3}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                  <span
                    className="progress-track"
                    role="img"
                    aria-label={`Progres ${student.overall}%`}
                  >
                    <span
                      className="progress-fill"
                      style={{ width: `${student.overall}%` }}
                    />
                  </span>
                  <span className="hint">
                    {student.overall}% · {student.completed_required}/
                    {student.total_required} {t('students.parts')} ·{' '}
                    {t('students.openComments', { n: student.open_comments })}
                  </span>
                  <span className="hint">{t('students.openIa')}</span>
                </span>
              </button>
            </li>
          ))}
          {students.length === 0 ? (
            <li className="empty-row">
              <span className="setting-icon" aria-hidden="true">
                <UsersIcon size={18} />
              </span>
              <span>{t('students.empty')}</span>
            </li>
          ) : null}
        </ul>
      </section>

      {view?.workspace ? (
        <StudentDraft view={view} onComment={comment} onResolve={resolve} />
      ) : null}
    </>
  )
}

function StudentDraft({
  view,
  onComment,
  onResolve,
}: {
  view: StudentState
  onComment: (itemId: string, body: string) => Promise<void>
  onResolve: (commentId: string, resolved: boolean) => Promise<void>
}) {
  const workspace = view.workspace
  const { t } = useLang()
  if (!workspace) return null

  return (
    <section className="card" style={{ marginTop: 16 }}>
      <h2>
        {view.profile.display_name} ·{' '}
        {workspace.subjects && workspace.subjects.length > 0
          ? workspace.subjects.join(' · ')
          : workspace.subject}
      </h2>
      <p className="hint">{t('students.readOnly')}</p>

      {(workspace.sections ?? []).map((section) => (
        <div className="panel-section" key={section.id}>
          <h3>{section.title}</h3>
          <ul className="plain-list">
            {section.items.map((item) => {
              const comments = view.comments.filter((c) => c.item_id === item.id)
              return (
                <li key={item.id}>
                  <strong>{item.title}</strong>{' '}
                  <span className="hint">· {t(`status.${item.status}` as StrKey)}</span>
                  <p>{item.content || t('students.notFilled')}</p>
                  {comments.map((comment) => (
                    <CommentBlock
                      key={comment.id}
                      comment={comment}
                      onResolve={onResolve}
                    />
                  ))}
                  <CommentForm
                    itemTitle={item.title}
                    onSubmit={(body) => onComment(item.id, body)}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </section>
  )
}

function CommentBlock({
  comment,
  onResolve,
}: {
  comment: ItemComment
  onResolve: (commentId: string, resolved: boolean) => Promise<void>
}) {
  const { t } = useLang()
  return (
    <div className={comment.resolved ? 'comment is-done' : 'comment'}>
      <p className="comment-meta">
        {comment.author_name} · {new Date(comment.created_at).toLocaleDateString('id-ID')}
        {comment.resolved ? ` · ${t('students.resolved')}` : ''}
      </p>
      <p className="comment-body">{comment.body}</p>
      <button
        className="text-link"
        type="button"
        onClick={() => onResolve(comment.id, !comment.resolved)}
      >
        {comment.resolved ? t('students.reopen') : t('students.markDone')}
      </button>
    </div>
  )
}

function CommentForm({
  itemTitle,
  onSubmit,
}: {
  itemTitle: string
  onSubmit: (body: string) => Promise<void>
}) {
  const { t } = useLang()
  const [body, setBody] = useState('')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!body.trim()) return
    await onSubmit(body)
    setBody('')
  }

  return (
    <form className="comment-form" onSubmit={submit}>
      <label className="field">
        <span>{t('students.commentFor', { title: itemTitle })}</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          maxLength={1000}
          required
        />
      </label>
      <button className="button" type="submit">
        {t('students.sendComment')}
      </button>
    </form>
  )
}
