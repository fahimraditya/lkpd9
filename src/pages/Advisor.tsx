import { useEffect, useState } from 'react'
import type { AdvisorSummary, AdvisorMessage, AdvisorRequest } from '../lib/types'
import {
  getAdvisors,
  requestAdvisor,
  getMyAdvisorRequests,
  getAdvisorInbox,
  respondAdvisorRequest,
  getAdvisorMessages,
  sendAdvisorMessage,
} from '../lib/api'
import type { AppState } from '../lib/types'
import { AdvisorStudents } from './AdvisorStudents'
import { UsersIcon } from '../components/icons'
import { initials } from '../lib/format'
import { useLang } from '../lib/lang'


interface Props {
  state: AppState
  advisorEligible?: boolean
}

export function Advisor({ state, advisorEligible = false }: Props) {
  const { t } = useLang()

  function statusLabel(status: string): string {
    if (status === 'accepted') return t('advisor.statusAccepted')
    if (status === 'rejected') return t('advisor.statusRejected')
    return t('advisor.statusPending')
  }
  const [tab, setTab] = useState(() =>
    state.profile.is_advisor ? 'siswa' : 'cari',
  )
  const [advisors, setAdvisors] = useState<AdvisorSummary[]>([])
  const [myRequests, setMyRequests] = useState<AdvisorRequest[]>([])
  const [inbox, setInbox] = useState<AdvisorRequest[]>([])
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null)
  const [messages, setMessages] = useState<AdvisorMessage[]>([])
  const [draft, setDraft] = useState('')
  const [requestAdvisorId, setRequestAdvisorId] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function refresh() {
    try {
      const [a, mine, box] = await Promise.all([
        getAdvisors(),
        getMyAdvisorRequests(),
        getAdvisorInbox(),
      ])
      setAdvisors(a)
      setMyRequests(mine)
      setInbox(box)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
  }, [])

  useEffect(() => {
    if (!selectedRequest || tab !== 'chat') return
    let active = true
    async function load() {
      try {
        const data = await getAdvisorMessages(selectedRequest as string)
        if (active) setMessages(data)
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : String(err))
      }
    }
    load()
    const timer = window.setInterval(load, 5000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
      }, [selectedRequest, tab])

  async function submitRequest(event: React.FormEvent) {
    event.preventDefault()
    if (!requestAdvisorId || !requestMessage.trim()) return
    try {
      await requestAdvisor(requestAdvisorId, requestMessage.trim())
      setRequestMessage('')
      await refresh()
      setTab('saya')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function respond(id: string, status: 'accepted' | 'rejected') {
    try {
      await respondAdvisorRequest(id, status)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault()
    if (!selectedRequest || !draft.trim()) return
    try {
      await sendAdvisorMessage(selectedRequest, draft.trim())
      setDraft('')
      const data = await getAdvisorMessages(selectedRequest)
      setMessages(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>
          {state.profile.is_advisor || advisorEligible
            ? 'Meet Your Client'
            : 'Call My Advisor'}
        </h1>
        <p className="page-sub">
          {state.profile.is_advisor
            ? t('advisor.subClient')
            : advisorEligible
              ? t('advisor.subEligible')
              : t('advisor.subStudent')}
        </p>
      </header>

      {advisorEligible && !state.profile.is_advisor ? (
        <section className="card advisor-activate-banner">
          <span className="setting-icon" aria-hidden="true">
            <UsersIcon size={19} />
          </span>
          <div className="entity-main">
            <h2>{t('advisor.bannerTitle')}</h2>
            <p className="notice-copy">{t('advisor.bannerCopy')}</p>
            <a className="button" href="#/settings">
              {t('advisor.openSettings')}
            </a>
          </div>
        </section>
      ) : null}

      {loading ? <p className="hint" role="status">Memuat...</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="tabs" role="tablist" aria-label="Advisor">
        {[
          ...(state.profile.is_advisor
            ? [{ id: 'siswa', label: t('advisor.tabClient') }]
            : []),
          { id: 'cari', label: t('advisor.tabFind') },
          { id: 'saya', label: t('advisor.tabMine') },
          { id: 'inbox', label: t('advisor.tabInbox') },
          { id: 'chat', label: t('advisor.tabChat') },
        ].map((t) => (
          <button
            key={t.id}
            className="tab"
            type="button"
            role="tab"
            aria-selected={t.id === tab}
            tabIndex={t.id === tab ? 0 : -1}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {state.profile.is_advisor ? (
        <div className="tab-panel" hidden={tab !== 'siswa'}>
          <AdvisorStudents />
        </div>
      ) : null}

      <div className="tab-panel" hidden={tab !== 'cari'}>
        <section className="card">
          <h2>{t('advisor.available')}</h2>
          <ul className="entity-list">
            {advisors.map((a) => (
              <li key={a.user_id} className="entity-card">
                <span className="avatar" aria-hidden="true">
                  {initials(a.display_name)}
                </span>
                <div className="entity-main">
                  <p className="entity-name">{a.display_name}</p>
                  {a.subject ? (
                    <div className="chip-row">
                      <span className="subject-chip">{a.subject}</span>
                    </div>
                  ) : null}
                  {a.bio ? <p className="hint">{a.bio}</p> : null}
                </div>
                <button className="button" type="button" onClick={() => { setRequestAdvisorId(a.user_id); setTab('saya') }}>
                  {t('advisor.requestFeedback')}
                </button>
              </li>
            ))}
            {advisors.length === 0 ? <li className="hint">{t('advisor.noAdvisors')}</li> : null}
          </ul>
        </section>
        {requestAdvisorId ? (
          <section className="card" style={{ marginTop: 16 }}>
            <h2>{t('advisor.sendRequestTitle')}</h2>
            <form className="form" onSubmit={submitRequest}>
              <label className="field">
                <span>{t('advisor.messageLabel')}</span>
                <textarea value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} rows={4} />
              </label>
              <button className="button" type="submit">{t('advisor.sendRequest')}</button>
            </form>
          </section>
        ) : null}
      </div>

      <div className="tab-panel" hidden={tab !== 'saya'}>
        <section className="card">
          <h2>{t('advisor.myRequests')}</h2>
          <ul className="entity-list">
            {myRequests.map((r) => (
              <li key={r.id} className="entity-card">
                <div className="entity-main">
                  <p className="entity-name">{r.advisor_name}</p>
                  <p className="hint">{r.message}</p>
                  {r.status === 'accepted' ? (
                    <button className="text-link" type="button" onClick={() => { setSelectedRequest(r.id); setTab('chat') }}>
                      {t('advisor.openChat')}
                    </button>
                  ) : null}
                </div>
                <span className={`status-pill is-${r.status}`}>
                  {statusLabel(r.status)}
                </span>
              </li>
            ))}
            {myRequests.length === 0 ? <li className="hint">{t('advisor.noRequests')}</li> : null}
          </ul>
        </section>
      </div>

      <div className="tab-panel" hidden={tab !== 'inbox'}>
        <section className="card">
          <h2>{t('advisor.inboxTitle')}</h2>
          <ul className="entity-list">
            {inbox.map((r) => (
              <li key={r.id} className="entity-card">
                <div className="entity-main">
                  <p className="entity-name">{r.mentee_name}</p>
                  <p className="hint">{r.message}</p>
                  {r.status === 'pending' ? (
                    <div className="source-actions">
                      <button className="button" type="button" onClick={() => respond(r.id, 'accepted')}>{t('advisor.accept')}</button>
                      <button className="text-link" type="button" onClick={() => respond(r.id, 'rejected')}>{t('advisor.decline')}</button>
                    </div>
                  ) : null}
                  {r.status === 'accepted' ? (
                    <button className="text-link" type="button" onClick={() => { setSelectedRequest(r.id); setTab('chat') }}>
                      {t('advisor.openChat')}
                    </button>
                  ) : null}
                </div>
                <span className={`status-pill is-${r.status}`}>
                  {statusLabel(r.status)}
                </span>
              </li>
            ))}
            {inbox.length === 0 ? <li className="hint">{t('advisor.noInbox')}</li> : null}
          </ul>
        </section>
      </div>

      <div className="tab-panel" hidden={tab !== 'chat'}>
        <section className="card">
          <h2>{t('advisor.chatTitle')}</h2>
          {!selectedRequest ? <p className="hint">{t('advisor.pickRequestChat')}</p> : null}
          {selectedRequest ? (
            <>
              <ul className="history">
                {messages.map((m) => (
                  <li key={m.id}>
                    <time>{m.sender_name}</time>
                    <span>{m.body}</span>
                  </li>
                ))}
                {messages.length === 0 ? <li className="hint">{t('advisor.noMessages')}</li> : null}
              </ul>
              <form className="form" onSubmit={sendMessage} style={{ marginTop: 16 }}>
                <label className="field">
                  <span>{t('advisor.messageLabel')}</span>
                  <input value={draft} onChange={(e) => setDraft(e.target.value)} />
                </label>
                <button className="button" type="submit">{t('advisor.send')}</button>
              </form>
            </>
          ) : null}
        </section>
      </div>
    </>
  )
}
