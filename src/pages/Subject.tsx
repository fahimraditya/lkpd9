import { useState } from 'react'
import { findSubject, SUBJECT_ACCENTS, SUBJECT_BACKGROUNDS, SUBJECT_EXAMPLE_RQS } from '../lib/subjects'
import { LayersIcon, SUBJECT_ICONS } from '../components/icons'
import { useLang, type StrKey } from '../lib/lang'
import type { AppState } from '../lib/types'
import type { Actions } from '../lib/actions'

interface Props {
  subjectName: string
  state: AppState
  actions: Actions
  busy?: boolean
  error?: string | null
}

const TABS: { id: string; labelKey: StrKey }[] = [
  { id: 'template', labelKey: 'subject.tabTemplate' },
  { id: 'panduan', labelKey: 'subject.tabGuides' },
  { id: 'kerangka', labelKey: 'subject.tabFramework' },
  { id: 'rq', labelKey: 'subject.tabRq' },
]

export function Subject({ subjectName, state, actions, busy = false, error = null }: Props) {
  const { t } = useLang()
  const info = findSubject(subjectName)
  const workspace = state.workspace
  const [tab, setTab] = useState('template')
  const [rq, setRq] = useState(workspace?.research_question ?? '')
  const [ideas, setIdeas] = useState('')
  const [noRq, setNoRq] = useState(!(workspace?.research_question ?? '').trim())
  const [draftUrl, setDraftUrl] = useState(workspace?.draft_url ?? '')

  if (!info) {
    return (
      <section className="card" role="status">
        <h2>{t('subject.notFound')}</h2>
      </section>
    )
  }

  function saveRq(event: React.FormEvent) {
    event.preventDefault()
    if (noRq) return
    if (rq.trim()) actions.setResearchQuestion(rq.trim())
  }

  function saveDraft(event: React.FormEvent) {
    event.preventDefault()
    actions.setDraftUrl(draftUrl.trim())
  }

  return (
    <>
      <header
        className="page-head subject-head"
        data-group={info.group}
        style={
          {
            '--subject-accent': SUBJECT_ACCENTS[info.name],
            ...(SUBJECT_BACKGROUNDS[info.name]
              ? {
                  '--subject-bg': `url("${SUBJECT_BACKGROUNDS[info.name].image}")`,
                  '--subject-pos': SUBJECT_BACKGROUNDS[info.name].pos,
                }
              : {}),
          } as React.CSSProperties
        }
      >
        <span className="subject-tile-icon">
          {(() => {
            const Icon = SUBJECT_ICONS[info.name] ?? LayersIcon
            return <Icon size={24} />
          })()}
        </span>
        <div>
          <h1>{info.name}</h1>
          <p className="page-sub">{t('subject.groupLine', { group: info.group })}</p>
        </div>
      </header>
      {busy ? <p className="hint" role="status" aria-live="polite">{t('dash.saving')}</p> : null}
      {error ? <p className="form-error" role="alert">{error}</p> : null}

      <div className="tabs" role="tablist" aria-label="Bagian subject">
        {TABS.map((tabDef) => (
          <button
            key={tabDef.id}
            className="tab"
            type="button"
            role="tab"
            aria-selected={tabDef.id === tab}
            tabIndex={tabDef.id === tab ? 0 : -1}
            onClick={() => setTab(tabDef.id)}
          >
            {t(tabDef.labelKey)}
          </button>
        ))}
      </div>

      <div className="tab-panel" hidden={tab !== 'template'}>
        <section className="card">
          <h2>Template</h2>
          <div className="entity-list">
            {info.templates.map((r) => (
              <a
                key={r.title}
                className="entity-card"
                href={r.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="entity-main">
                  <span className="entity-name">{r.title}</span>
                  <span className="hint" style={{ display: 'block' }}>
                    {t('subject.openTemplate')}
                  </span>
                </span>
              </a>
            ))}
          </div>
          <p className="hint">{t('subject.placeholderHint')}</p>
        </section>
      </div>

      <div className="tab-panel" hidden={tab !== 'panduan'}>
        <section className="card">
          <h2>{t('subject.tabGuides')}</h2>
          <div className="entity-list">
            {info.guides.map((r) => (
              <a
                key={r.title}
                className="entity-card"
                href={r.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="entity-main">
                  <span className="entity-name">{r.title}</span>
                  <span className="hint" style={{ display: 'block' }}>
                    {t('subject.openGuide')}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>

      <div className="tab-panel" hidden={tab !== 'kerangka'}>
        <section className="card">
          <h2>{t('subject.frameworkTitle')}</h2>
          <p className="notice-copy">{t('subject.frameworkCopy')}</p>
          <a className="button" href="#/my-ia/kerangka" style={{ marginTop: 12 }}>{t('subject.openFramework')}</a>
          <form className="form" onSubmit={saveDraft} style={{ marginTop: 16 }}>
            <label className="field">
              <span>{t('subject.draftLabel')}</span>
              <input value={draftUrl} onChange={(e) => setDraftUrl(e.target.value)} placeholder="https://docs.google.com/..." />
            </label>
            <button className="button" type="submit">{t('subject.saveDraft')}</button>
          </form>
          {draftUrl ? (
            <p className="hint" style={{ marginTop: 8 }}>
              {t('subject.draftPrefix')}: <a href={draftUrl} target="_blank" rel="noreferrer">{draftUrl}</a>
            </p>
          ) : null}
        </section>
      </div>

      <div className="tab-panel" hidden={tab !== 'rq'}>
        <section className="card">
          <h2>Research question</h2>
          <form className="form" onSubmit={saveRq}>
            <label className="field">
              <span>{t('subject.rqLabel')}</span>
              <textarea value={rq} onChange={(e) => setRq(e.target.value)} rows={3} disabled={noRq} />
            </label>
            <label className="field">
              <span>{t('subject.ideaLabel')}</span>
              <textarea value={ideas} onChange={(e) => setIdeas(e.target.value)} rows={3} placeholder={t('subject.ideaPlaceholder')} />
            </label>
            <label>
              <input type="checkbox" checked={noRq} onChange={(e) => setNoRq(e.target.checked)} /> {t('subject.noRqLabel')}
            </label>
            {!noRq ? <button className="button" type="submit">{t('subject.saveRq')}</button> : null}
          </form>

          {noRq ? (
            <div style={{ marginTop: 16 }}>
              <h3>{t('subject.rqHowTo')}</h3>
              <ol className="plain-list">
                {info.rqSteps.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>
          ) : null}

          {SUBJECT_EXAMPLE_RQS[info.name] ? (
            <div style={{ marginTop: 24 }}>
              <h3>{t('subject.rqExamplesTitle')}</h3>
              <p className="hint">{t('subject.rqExamplesHint')}</p>
              <div className="entity-list" style={{ marginTop: 12 }}>
                {SUBJECT_EXAMPLE_RQS[info.name].map((example) => (
                  <div key={example} className="entity-card">
                    <span className="entity-main">{example}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </>
  )
}
