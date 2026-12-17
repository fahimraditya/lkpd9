import { useEffect, useState } from 'react'
import type {
  AppState,
  AdvisorSummary,
  Consultation,
  ShowcaseSlot,
  ShowcaseView,
} from '../lib/types'
import {
  getAdvisors,
  createConsultation,
  listMyConsultations,
  listAdvisorConsultations,
  getConsultation,
  replyConsultation,
  closeConsultation,
  listAdvisorShowcases,
  listMyShowcases,
  getShowcaseView,
  signedShowcaseUrl,
  uploadShowcasePdf,
  saveShowcaseSummary,
  setShowcasePublished,
  removeShowcaseFile,
} from '../lib/api'
import { AdvisorStudents } from './AdvisorStudents'
import { SUBJECT_ICONS } from '../components/icons'
import { initials } from '../lib/format'
import { SUBJECT_ACCENTS, SUBJECT_GROUPS } from '../lib/subjects'
import { useLang, type StrKey } from '../lib/lang'

interface Props {
  state: AppState
  advisorEligible?: boolean
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

const SLOT_NAMES = ['utama', 'backup1', 'backup2'] as const
type SlotName = (typeof SLOT_NAMES)[number]

function slotLabelKey(slot: string): StrKey {
  if (slot === 'utama') return 'showcase.slotUtama'
  if (slot === 'backup1') return 'showcase.slotBackup1'
  return 'showcase.slotBackup2'
}

function SlotEditor({
  subject,
  slot,
  row,
  onChanged,
}: {
  subject: string
  slot: SlotName
  row?: ShowcaseSlot
  onChanged: () => Promise<void>
}) {
  const { t } = useLang()
  const [title, setTitle] = useState(row?.rq_title ?? '')
  const [intro, setIntro] = useState(row?.intro_summary ?? '')
  const [theory, setTheory] = useState(row?.theory_summary ?? '')
  const [formula, setFormula] = useState(row?.formula_summary ?? '')
  const [methods, setMethods] = useState(row?.methods_summary ?? '')
  const [sources, setSources] = useState(row?.sources_summary ?? '')
  const [appendix, setAppendix] = useState(row?.appendix_summary ?? '')
  const [localError, setLocalError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setLocalError(null)
    try {
      await task()
      await onChanged()
    } catch (err) {
      setLocalError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setLocalError(t('showcase.notPdf'))
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setLocalError(t('showcase.fileTooBig'))
      return
    }
    await run(async () => {
      await uploadShowcasePdf(subject, slot, file)
    })
  }

  const fields: Array<{
    label: StrKey
    value: string
    set: (v: string) => void
    max: number
  }> = [
    { label: 'showcase.title', value: title, set: setTitle, max: 200 },
    { label: 'showcase.intro', value: intro, set: setIntro, max: 600 },
    { label: 'showcase.theory', value: theory, set: setTheory, max: 600 },
    { label: 'showcase.formula', value: formula, set: setFormula, max: 300 },
    { label: 'showcase.methods', value: methods, set: setMethods, max: 800 },
    { label: 'showcase.sources', value: sources, set: setSources, max: 600 },
    { label: 'showcase.appendix', value: appendix, set: setAppendix, max: 400 },
  ]

  return (
    <div className="slot-editor">
      <div className="slot-editor-head">
        <strong>{t(slotLabelKey(slot))}</strong>
        <span className={`status-pill is-${row?.published ? 'answered' : 'open'}`}>
          {row?.published ? t('showcase.published') : t('showcase.draft')}
        </span>
      </div>
      <p className="hint">
        {row?.file_name
          ? `${row.file_name} · ${((row.file_size ?? 0) / 1024 / 1024).toFixed(1)} MB`
          : t('showcase.noFile')}
      </p>
      <div className="source-actions">
        <label className="button" style={{ cursor: 'pointer' }}>
          {row?.storage_path ? t('showcase.replacePdf') : t('showcase.uploadPdf')}
          <input
            type="file"
            accept="application/pdf"
            hidden
            disabled={busy}
            onChange={onFile}
          />
        </label>
        {row?.storage_path ? (
          <button
            className="text-link"
            type="button"
            disabled={busy}
            onClick={() => run(async () => void (await removeShowcaseFile(subject, slot)))}
          >
            {t('showcase.removeFile')}
          </button>
        ) : null}
      </div>
      {localError ? (
        <p className="form-error" role="alert">
          {localError}
        </p>
      ) : null}
      <form
        className="form"
        onSubmit={(event) => {
          event.preventDefault()
          void run(async () => {
            await saveShowcaseSummary(subject, slot, {
              rq_title: title,
              intro_summary: intro,
              theory_summary: theory,
              formula_summary: formula,
              methods_summary: methods,
              sources_summary: sources,
              appendix_summary: appendix,
            })
          })
        }}
      >
        {fields.map((f) => (
          <label className="field" key={f.label}>
            <span>{t(f.label)}</span>
            <textarea
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              maxLength={f.max}
              rows={f.label === 'showcase.title' ? 1 : 2}
            />
          </label>
        ))}
        <div className="source-actions">
          <button className="button" type="submit" disabled={busy}>
            {t('showcase.saveSummary')}
          </button>
          <button
            className="text-link"
            type="button"
            disabled={busy || !row}
            onClick={() =>
              run(async () => {
                await setShowcasePublished(subject, slot, !row?.published)
              })
            }
          >
            {row?.published ? t('showcase.unpublish') : t('showcase.publish')}
          </button>
        </div>
      </form>
    </div>
  )
}

export function Advisor({ state }: Props) {
  const { lang, t } = useLang()
  const profile = state.profile
  const advisorLike = profile.is_advisor || profile.is_superadmin

  function statusLabel(status: string): string {
    if (status === 'answered') return t('consult.statusAnswered')
    if (status === 'closed') return t('consult.statusClosed')
    return t('consult.statusOpen')
  }

  function lastSeenLabel(iso: string | null): string {
    if (!iso) return t('advisor.notActiveYet')
    const diffMs = Date.now() - new Date(iso).getTime()
    const minutes = Math.floor(diffMs / 60000)
    const rtf = new Intl.RelativeTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
      numeric: 'auto',
      style: 'narrow',
    })
    if (minutes < 1) return t('advisor.onlineNow')
    if (minutes < 60) return t('advisor.lastSeenAt', { when: rtf.format(-minutes, 'minute') })
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return t('advisor.lastSeenAt', { when: rtf.format(-hours, 'hour') })
    return t('advisor.lastSeenAt', {
      when: rtf.format(-Math.floor(hours / 24), 'day'),
    })
  }

  const [tab, setTab] = useState(() => (advisorLike ? 'siswa' : 'cari'))
  const [selectedSubject, setSelectedSubject] = useState(
    () => state.workspace?.subjects?.[0] ?? 'Business Management',
  )
  const [advisors, setAdvisors] = useState<AdvisorSummary[]>([])
  const [myConsults, setMyConsults] = useState<Consultation[]>([])
  const [subjectConsults, setSubjectConsults] = useState<Consultation[]>([])
  const [selected, setSelected] = useState<Consultation | null>(null)
  const [draft, setDraft] = useState('')
  const [topic, setTopic] = useState('')
  const [message, setMessage] = useState('')
  const [showcase, setShowcase] = useState<ShowcaseView | null>(null)
  const [showcaseSlots, setShowcaseSlots] = useState<ShowcaseSlot[]>([])
  const [activeSlot, setActiveSlot] = useState<string | null>(null)
  const [signedUrl, setSignedUrl] = useState<string | null>(null)
  const [mySlots, setMySlots] = useState<ShowcaseSlot[]>([])
  const [mgmtSubject, setMgmtSubject] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const ownSubjects =
    profile.advisor_subjects && profile.advisor_subjects.length > 0
      ? profile.advisor_subjects
      : profile.advisor_subject
        ? [profile.advisor_subject]
        : []

  const people = advisors.filter(
    (a) =>
      a.subjects.includes(selectedSubject) || a.subject === selectedSubject,
  )

  async function refresh() {
    try {
      const [a, mine, inbox, slots] = await Promise.all([
        getAdvisors(),
        listMyConsultations(),
        advisorLike ? listAdvisorConsultations() : Promise.resolve([]),
        advisorLike ? listMyShowcases() : Promise.resolve([]),
      ])
      setAdvisors(a)
      setMyConsults(mine)
      setSubjectConsults(inbox)
      setMySlots(slots)
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selected || tab !== 'chat') return
    const consultationId = selected.id
    let active = true
    async function load() {
      try {
        const data = await getConsultation(consultationId)
        if (active) setSelected(data)
      } catch (err) {
        if (active) setError(errorMessage(err))
      }
    }
    load()
    const timer = window.setInterval(load, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [selected?.id, tab])

  async function submitConsult(event: React.FormEvent) {
    event.preventDefault()
    if (!topic.trim() || !message.trim()) return
    try {
      const created = await createConsultation(
        selectedSubject,
        topic.trim(),
        message.trim(),
      )
      setTopic('')
      setMessage('')
      await refresh()
      setSelected(created)
      setTab('chat')
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault()
    if (!selected || !draft.trim()) return
    try {
      setSelected(await replyConsultation(selected.id, draft.trim()))
      setDraft('')
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function closeSelected() {
    if (!selected) return
    try {
      setSelected(await closeConsultation(selected.id))
      await refresh()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function openThread(consultation: Consultation) {
    setSelected(consultation)
    setTab('chat')
    try {
      setSelected(await getConsultation(consultation.id))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function selectShowcaseSlot(advisorId: string, slotRow: ShowcaseSlot) {
    const view = await getShowcaseView(advisorId, selectedSubject, slotRow.slot)
    setShowcase(view)
    setActiveSlot(slotRow.slot)
    setSignedUrl(
      view.showcase.storage_path
        ? await signedShowcaseUrl(view.showcase.storage_path)
        : null,
    )
  }

  async function openShowcase(advisorId: string) {
    try {
      setError(null)
      const slots = await listAdvisorShowcases(advisorId, selectedSubject)
      setShowcaseSlots(slots)
      if (slots.length === 0) {
        setShowcase(null)
        setSignedUrl(null)
        return
      }
      await selectShowcaseSlot(advisorId, slots[0])
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  function consultRow(c: Consultation) {
    return (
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
            onClick={() => openThread(c)}
          >
            {t('advisor.openChat')}
          </button>
        </div>
        <span className={`status-pill is-${c.status}`}>{statusLabel(c.status)}</span>
      </li>
    )
  }

  return (
    <>
      <header className="page-head">
        <h1>{advisorLike ? 'Meet Your Client' : 'Call My Advisor'}</h1>
        <p className="page-sub">
          {profile.is_superadmin
            ? t('advisor.superadmin')
            : profile.is_advisor
              ? t('advisor.subClient')
              : t('advisor.subStudent')}
        </p>
      </header>

      {loading ? <p className="hint" role="status">Memuat...</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      {advisorLike && ownSubjects.length > 0 ? (
        <section className="card" aria-labelledby="advisor-slot-manager">
          <h2 id="advisor-slot-manager">{t('showcase.manageTitle')}</h2>
          <div className="chip-row" style={{ marginBottom: 14 }}>
            {ownSubjects.map((subject) => (
              <button
                key={subject}
                type="button"
                className="filter-chip"
                aria-pressed={(mgmtSubject || ownSubjects[0]) === subject}
                onClick={() => setMgmtSubject(subject)}
              >
                {subject}
              </button>
            ))}
          </div>
          {SLOT_NAMES.map((slot) => (
            <SlotEditor
              key={`${mgmtSubject || ownSubjects[0]}:${slot}`}
              subject={mgmtSubject || ownSubjects[0]}
              slot={slot}
              row={mySlots.find(
                (s) =>
                  s.subject === (mgmtSubject || ownSubjects[0]) &&
                  s.slot === slot,
              )}
              onChanged={refresh}
            />
          ))}
        </section>
      ) : null}

      <div className="tabs" role="tablist" aria-label="Advisor">
        {[
          ...(advisorLike ? [{ id: 'siswa', label: t('advisor.tabClient') }] : []),
          { id: 'cari', label: t('advisor.tabFind') },
          { id: 'saya', label: t('consult.tabMine') },
          ...(advisorLike
            ? [{ id: 'masuk', label: t('consult.tabInbox') }]
            : []),
          { id: 'chat', label: t('advisor.tabChat') },
        ].map((tabItem) => (
          <button
            key={tabItem.id}
            className="tab"
            type="button"
            role="tab"
            aria-selected={tabItem.id === tab}
            tabIndex={tabItem.id === tab ? 0 : -1}
            onClick={() => setTab(tabItem.id)}
          >
            {tabItem.label}
          </button>
        ))}
      </div>

      {advisorLike ? (
        <div className="tab-panel" hidden={tab !== 'siswa'}>
          <AdvisorStudents />
        </div>
      ) : null}

      <div className="tab-panel" hidden={tab !== 'cari'}>
        <section className="card advisor-directory">
          <h2>{t('advisor.subjectsTitle')}</h2>
          <p className="hint">{t('advisor.subjectsHint')}</p>
          {SUBJECT_GROUPS.map((group) => (
            <div key={group.group} className="advisor-subject-group">
              <h3>{group.label}</h3>
              <div className="advisor-subject-grid">
                {group.subjects.map((subject) => {
                  const Icon = SUBJECT_ICONS[subject]
                  const count = advisors.filter(
                    (a) => a.subjects.includes(subject) || a.subject === subject,
                  ).length
                  return (
                    <button
                      key={subject}
                      type="button"
                      className="advisor-subject-btn"
                      aria-pressed={selectedSubject === subject}
                      style={
                        {
                          '--subject-accent': SUBJECT_ACCENTS[subject],
                        } as React.CSSProperties
                      }
                      onClick={() => setSelectedSubject(subject)}
                    >
                      <span className="subject-tile-icon advisor-subject-icon" aria-hidden="true">
                        {Icon ? <Icon size={19} /> : null}
                      </span>
                      <span className="entity-main">
                        <span className="entity-name">{subject}</span>
                        <span className="hint">
                          {t('advisor.directoryCount', { n: count })}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </section>

        <section className="card" aria-labelledby="advisor-directory-title">
          <div className="card-head">
            <h2 id="advisor-directory-title">{selectedSubject}</h2>
            <span className="hint">
              {t('advisor.directoryCount', { n: people.length })}
            </span>
          </div>
          <div className="advisor-rows">
            {people.map((advisor) => (
              <article
                key={advisor.user_id}
                className="advisor-row-card"
                style={
                  {
                    '--subject-accent': SUBJECT_ACCENTS[selectedSubject],
                  } as React.CSSProperties
                }
              >
                <span className="avatar advisor-avatar" aria-hidden="true">
                  {initials(advisor.display_name)}
                </span>
                <div className="entity-main">
                  <h3 className="entity-name">{advisor.display_name}</h3>
                  <p className="hint advisor-card-subjects">
                    {advisor.subjects.join(' · ') || selectedSubject}
                  </p>
                  <span
                    className={`advisor-presence${advisor.online ? ' is-online' : ''}`}
                  >
                    <span className="presence-dot" aria-hidden="true" />
                    {advisor.online
                      ? t('advisor.onlineNow')
                      : lastSeenLabel(advisor.last_seen_at)}
                  </span>
                  {advisor.bio ? <p className="hint">{advisor.bio}</p> : null}
                </div>
                <div className="advisor-row-actions">
                  <button
                    className="button"
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('consult-form')
                        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                    }}
                  >
                    {t('advisor.consultCta')}
                  </button>
                  {advisor.showcase_subjects.includes(selectedSubject) ? (
                    <button
                      className="text-link"
                      type="button"
                      onClick={() => openShowcase(advisor.user_id)}
                    >
                      {t('advisor.viewShowcase')}
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
            {people.length === 0 ? (
              <p className="hint">{t('advisor.noAdvisors')}</p>
            ) : null}
          </div>
        </section>

        <section id="consult-form" className="card" style={{ marginTop: 16 }}>
          <h2>{t('consult.createTitle')}</h2>
          <p className="hint">{selectedSubject}</p>
          <form className="form" onSubmit={submitConsult}>
            <label className="field">
              <span>{t('consult.topic')}</span>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                maxLength={200}
                required
              />
            </label>
            <label className="field">
              <span>{t('consult.message')}</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
              />
            </label>
            <button className="button" type="submit">
              {t('consult.send')}
            </button>
          </form>
        </section>

        {showcase ? (
          <section className="card" style={{ marginTop: 16 }}>
            <h2>
              {t('advisor.showcaseTitle', {
                name: showcase.profile.display_name,
              })}
            </h2>
            <div className="chip-row" style={{ marginBottom: 12 }}>
              {showcaseSlots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="filter-chip"
                  aria-pressed={activeSlot === s.slot}
                  onClick={() =>
                    selectShowcaseSlot(showcase.showcase.advisor_id, s)
                  }
                >
                  {t(slotLabelKey(s.slot))}
                </button>
              ))}
            </div>
            {signedUrl ? (
              <iframe
                className="showcase-frame"
                src={signedUrl}
                title={showcase.showcase.rq_title || t('advisor.viewShowcase')}
              />
            ) : (
              <p className="hint">{t('showcase.noFile')}</p>
            )}
            <dl className="showcase-summary">
              {showcase.showcase.rq_title ? (
                <>
                  <dt>{t('showcase.title')}</dt>
                  <dd>{showcase.showcase.rq_title}</dd>
                </>
              ) : null}
              {showcase.showcase.intro_summary ? (
                <>
                  <dt>{t('showcase.intro')}</dt>
                  <dd>{showcase.showcase.intro_summary}</dd>
                </>
              ) : null}
              {showcase.showcase.theory_summary ? (
                <>
                  <dt>{t('showcase.theory')}</dt>
                  <dd>{showcase.showcase.theory_summary}</dd>
                </>
              ) : null}
              {showcase.showcase.formula_summary ? (
                <>
                  <dt>{t('showcase.formula')}</dt>
                  <dd>{showcase.showcase.formula_summary}</dd>
                </>
              ) : null}
              {showcase.showcase.methods_summary ? (
                <>
                  <dt>{t('showcase.methods')}</dt>
                  <dd>{showcase.showcase.methods_summary}</dd>
                </>
              ) : null}
              {showcase.showcase.sources_summary ? (
                <>
                  <dt>{t('showcase.sources')}</dt>
                  <dd>{showcase.showcase.sources_summary}</dd>
                </>
              ) : null}
              {showcase.showcase.appendix_summary ? (
                <>
                  <dt>{t('showcase.appendix')}</dt>
                  <dd>{showcase.showcase.appendix_summary}</dd>
                </>
              ) : null}
            </dl>
          </section>
        ) : null}
      </div>

      <div className="tab-panel" hidden={tab !== 'saya'}>
        <section className="card">
          <h2>{t('consult.tabMine')}</h2>
          <ul className="entity-list">
            {myConsults.map(consultRow)}
            {myConsults.length === 0 ? (
              <li className="hint">{t('consult.emptyMine')}</li>
            ) : null}
          </ul>
        </section>
      </div>

      {advisorLike ? (
        <div className="tab-panel" hidden={tab !== 'masuk'}>
          <section className="card">
            <h2>{t('consult.tabInbox')}</h2>
            <ul className="entity-list">
              {subjectConsults.map(consultRow)}
              {subjectConsults.length === 0 ? (
                <li className="hint">{t('consult.emptyInbox')}</li>
              ) : null}
            </ul>
          </section>
        </div>
      ) : null}

      <div className="tab-panel" hidden={tab !== 'chat'}>
        <section className="card">
          <h2>{t('advisor.chatTitle')}</h2>
          {!selected ? <p className="hint">{t('advisor.pickRequestChat')}</p> : null}
          {selected ? (
            <>
              <p className="hint">
                <strong>{selected.topic ?? ''}</strong> · {selected.subject} ·{' '}
                {statusLabel(selected.status)}
              </p>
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
                {selected.replies.length === 0 ? (
                  <li className="hint">{t('advisor.noMessages')}</li>
                ) : null}
              </ul>
              {selected.status !== 'closed' ? (
                <form className="form" onSubmit={sendReply} style={{ marginTop: 16 }}>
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
              {myConsults.some((c) => c.id === selected.id) ||
              profile.is_superadmin ? (
                selected.status !== 'closed' ? (
                  <button
                    className="text-link"
                    type="button"
                    onClick={closeSelected}
                  >
                    {t('consult.close')}
                  </button>
                ) : null
              ) : null}
            </>
          ) : null}
        </section>
      </div>
    </>
  )
}
