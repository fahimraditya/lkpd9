import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  deleteAiConversation,
  getAiConfig,
  getAiConversations,
  getAiMessages,
  renameAiConversation,
  sendAiMessage,
} from '../lib/api'
import { firstName } from '../lib/format'
import { useLang, type StrKey } from '../lib/lang'
import { applyColorScheme, storedColorScheme, systemPrefersDark } from '../lib/theme'
import type { AiConfig, AiConversation, AiMessage } from '../lib/types'
import {
  AiModelPicker,
  AI_MODEL_STORAGE_KEY,
  FALLBACK_TIERS,
  resolveAiTier,
  tierDisplayName,
  type AiModelChoice,
} from '../components/AiModelPicker'
import { AiSidebar } from '../components/AiSidebar'
import { ArrowUpIcon, MenuIcon, MessageIcon } from '../components/icons'

const MAX_MESSAGE = 2000
const DEFAULT_LIMIT = 50
const DEFAULT_TEMPEST_LIMIT = 10
const SUGGESTIONS: StrKey[] = ['ai.suggest1', 'ai.suggest2', 'ai.suggest3', 'ai.suggest4']

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function readModelChoice(): AiModelChoice {
  try {
    const stored = typeof localStorage === 'undefined' ? null : localStorage.getItem(AI_MODEL_STORAGE_KEY)
    if (stored === 'auto' || stored === 'breeze' || stored === 'gale' || stored === 'tempest') {
      return stored
    }
  } catch {
    // Default selection still works without storage.
  }
  return 'auto'
}

function initialTheme(): 'light' | 'dark' {
  const preference = storedColorScheme()
  if (preference === 'light' || preference === 'dark') return preference
  return systemPrefersDark() ? 'dark' : 'light'
}

function renderInline(text: string, prefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\n]+\*|_[^_\n]+_)/g)
  return parts.map((part, index) => {
    const key = `${prefix}-${index}`
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key}>{part.slice(1, -1)}</code>
    }
    if (
      (part.startsWith('*') && part.endsWith('*') && part.length > 2) ||
      (part.startsWith('_') && part.endsWith('_') && part.length > 2)
    ) {
      return <em key={key}>{part.slice(1, -1)}</em>
    }
    return part
  })
}

// Safe markdown-lite: returns React nodes, never HTML strings.
function renderRich(content: string): ReactNode[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let para: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  let code: string[] | null = null

  const flushPara = () => {
    if (para.length === 0) return
    const key = `p-${blocks.length}`
    blocks.push(
      <p key={key}>
        {para.map((line, index) => (
          <span key={index}>
            {index > 0 ? <br /> : null}
            {renderInline(line, `${key}-${index}`)}
          </span>
        ))}
      </p>,
    )
    para = []
  }

  const flushList = () => {
    if (!list) return
    const items = list.items.map((item, index) => (
      <li key={index}>{renderInline(item, `li-${blocks.length}-${index}`)}</li>
    ))
    blocks.push(
      list.ordered ? (
        <ol key={`list-${blocks.length}`}>{items}</ol>
      ) : (
        <ul key={`list-${blocks.length}`}>{items}</ul>
      ),
    )
    list = null
  }

  const flushAll = () => {
    flushPara()
    flushList()
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (code) {
      if (line.trim().startsWith('```')) {
        blocks.push(
          <pre key={`code-${blocks.length}`}>
            <code>{code.join('\n')}</code>
          </pre>,
        )
        code = null
      } else {
        code.push(rawLine)
      }
      continue
    }
    if (line.trim().startsWith('```')) {
      flushAll()
      code = []
      continue
    }
    if (line.trim() === '') {
      flushAll()
      continue
    }
    const heading = line.match(/^#{1,4}\s+(.+)$/)
    if (heading) {
      flushAll()
      blocks.push(
        <p key={`h-${blocks.length}`} className="ai-md-heading">
          {renderInline(heading[1], `h-${blocks.length}`)}
        </p>,
      )
      continue
    }
    const bullet = line.match(/^\s*[-*•]\s+(.+)$/)
    if (bullet) {
      flushPara()
      if (list && list.ordered) flushList()
      if (!list) list = { ordered: false, items: [] }
      list.items.push(bullet[1])
      continue
    }
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (numbered) {
      flushPara()
      if (list && !list.ordered) flushList()
      if (!list) list = { ordered: true, items: [] }
      list.items.push(numbered[1])
      continue
    }
    if (list) flushList()
    para.push(line.trim())
  }
  if (code) {
    blocks.push(
      <pre key={`code-${blocks.length}`}>
        <code>{code.join('\n')}</code>
      </pre>,
    )
  }
  flushAll()
  return blocks.length > 0 ? blocks : [content]
}

export function AiEmptyState({
  onPick,
  name,
  children,
}: {
  onPick: (text: string) => void
  name?: string
  children?: ReactNode
}) {
  const { t } = useLang()
  return (
    <div className="ai-welcome">
      <div className="ai-welcome-head">
        <img src="/kaze-logo.png" alt="Kaze" className="ai-welcome-logo" />
        <span className="ai-welcome-pill">
          <img src="/kaze-mark.png" alt="" className="ai-pill-mark" aria-hidden="true" />
          {t('ai.heroPill')}
        </span>
        <h2>{name ? t('ai.greeting', { name }) : t('ai.greetingPlain')}</h2>
        <p>{t('ai.emptyBody')}</p>
      </div>

      {children ? <div className="ai-welcome-composer">{children}</div> : null}

      <div className="ai-suggestions">
        {SUGGESTIONS.map((key, index) => (
          <button
            key={key}
            type="button"
            className="ai-suggestion"
            onClick={() => onPick(t(key))}
          >
            <span className="ai-suggestion-top" aria-hidden="true">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <span className="ai-suggestion-arrow">↗</span>
            </span>
            <span className="ai-suggestion-text">{t(key)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

interface Props {
  displayName?: string
  isAdvisor?: boolean
  isSuperadmin?: boolean
}

export function AiChat({ displayName = '', isAdvisor = false, isSuperadmin = false }: Props) {
  const { t } = useLang()
  const [conversations, setConversations] = useState<AiConversation[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<AiMessage[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [sending, setSending] = useState(false)
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [config, setConfig] = useState<AiConfig | null>(null)
  const [modelChoice, setModelChoice] = useState<AiModelChoice>(readModelChoice)
  const [limit, setLimit] = useState(DEFAULT_LIMIT)
  const [remaining, setRemaining] = useState<number | null>(null)
  const [tempestLimit, setTempestLimit] = useState(DEFAULT_TEMPEST_LIMIT)
  const [tempestRemaining, setTempestRemaining] = useState<number | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme)
  const endRef = useRef<HTMLDivElement | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const skipLoadRef = useRef<string | null>(null)
  const loadSeqRef = useRef(0)

  const tiers = config?.tiers?.length ? config.tiers : FALLBACK_TIERS
  const effectiveChoice: AiModelChoice =
    modelChoice === 'tempest' && tempestRemaining === 0 ? 'auto' : modelChoice
  const resolvedTier = resolveAiTier(tiers, effectiveChoice, config?.defaultTier ?? 'gale')
  const loading = loadingList || loadingMessages
  const outOfQuota = remaining === 0
  const noTier = !resolvedTier
  const composerDisabled = loading || noTier || outOfQuota
  const showEmpty = !loading && messages.length === 0 && !sending
  const activeConversation = conversations.find((conversation) => conversation.id === activeId) ?? null
  const activeTitle = activeConversation?.title ?? t('ai.title')
  const roleLabel = isSuperadmin ? t('advisor.superadmin') : isAdvisor ? 'Advisor' : t('role.student')

  useEffect(() => {
    let active = true

    getAiConfig()
      .then((nextConfig) => {
        if (!active) return
        setConfig(nextConfig)
        setLimit(nextConfig.dailyLimit > 0 ? nextConfig.dailyLimit : DEFAULT_LIMIT)
        setTempestLimit(
          nextConfig.tempestLimit > 0 ? nextConfig.tempestLimit : DEFAULT_TEMPEST_LIMIT,
        )
        setRemaining(
          typeof nextConfig.remaining === 'number' ? Math.max(0, nextConfig.remaining) : null,
        )
        setTempestRemaining(
          typeof nextConfig.tempestRemaining === 'number'
            ? Math.max(0, nextConfig.tempestRemaining)
            : null,
        )
        setModelChoice((current) => {
          if (current === 'auto') return current
          if (current === 'tempest' && nextConfig.tempestRemaining === 0) return 'auto'
          const chosen = nextConfig.tiers.find((tier) => tier.id === current)
          return chosen?.available ? current : 'auto'
        })
      })
      .catch(() => {
        // Config is optional: the send endpoint still validates tier and quota.
      })

    getAiConversations()
      .then((list) => {
        if (!active) return
        setConversations(list)
        if (list.length > 0) {
          setLoadingMessages(true)
          setActiveId(list[0].id)
        }
      })
      .catch(() => {
        if (active) setError(t('ai.historyFailed'))
      })
      .finally(() => {
        if (active) setLoadingList(false)
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!activeId) {
      setMessages([])
      setLoadingMessages(false)
      return
    }
    if (skipLoadRef.current === activeId) {
      skipLoadRef.current = null
      setLoadingMessages(false)
      return
    }

    let active = true
    const seq = ++loadSeqRef.current
    setLoadingMessages(true)
    getAiMessages(activeId)
      .then((list) => {
        if (active && loadSeqRef.current === seq) setMessages(list)
      })
      .catch((err) => {
        if (active && loadSeqRef.current === seq) setError(errorMessage(err))
      })
      .finally(() => {
        if (active && loadSeqRef.current === seq) setLoadingMessages(false)
      })
    return () => {
      active = false
    }
  }, [activeId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, sending])

  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [input])

  useEffect(() => {
    try {
      localStorage.setItem(AI_MODEL_STORAGE_KEY, modelChoice)
    } catch {
      // Selection still applies for this session.
    }
  }, [modelChoice])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text || sending || composerDisabled || text.length > MAX_MESSAGE || !resolvedTier) return

    const now = Date.now()
    const tempId = `local-user-${now}`
    const existingActiveId = activeId
    setSending(true)
    setError(null)
    setInput('')
    setMessages((prev) => [
      ...prev,
      {
        id: tempId,
        conversation_id: existingActiveId,
        role: 'user',
        content: text,
        created_at: new Date(now).toISOString(),
      },
    ])

    try {
      const result = await sendAiMessage(text, resolvedTier.id, existingActiveId)
      const isNew = existingActiveId === null

      setMessages((prev) => [
        ...prev.map((message) =>
          message.id === tempId ? { ...message, conversation_id: result.conversationId } : message,
        ),
        {
          id: `local-ai-${Date.now()}`,
          conversation_id: result.conversationId,
          role: 'assistant',
          content: result.reply,
          created_at: new Date().toISOString(),
          tier: result.tier,
        },
      ])
      setRemaining(result.remaining)
      setLimit(result.limit)
      if (result.tempestLimit > 0) setTempestLimit(result.tempestLimit)
      if (typeof result.tempestRemaining === 'number') {
        setTempestRemaining(Math.max(0, result.tempestRemaining))
        if (result.tier === 'tempest' && result.tempestRemaining === 0) {
          setModelChoice('auto')
        }
      }

      if (isNew) {
        skipLoadRef.current = result.conversationId
        setActiveId(result.conversationId)
      }

      try {
        const list = await getAiConversations()
        setConversations(list)
      } catch {
        setConversations((prev) => {
          const title = result.conversationTitle || text.slice(0, 64)
          const rest = prev.filter((conversation) => conversation.id !== result.conversationId)
          return [
            {
              id: result.conversationId,
              title,
              updated_at: new Date().toISOString(),
            },
            ...rest,
          ]
        })
      }
    } catch (err) {
      setMessages((prev) => prev.filter((message) => message.id !== tempId))
      setInput(text)
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  function openConversation(id: string) {
    if (sending) return
    setSidebarOpen(false)
    if (id === activeId) return
    setError(null)
    setLoadingMessages(true)
    setActiveId(id)
  }

  function newChat() {
    if (sending) return
    setError(null)
    setInput('')
    setActiveId(null)
    setSidebarOpen(false)
  }

  async function handleRename(id: string, title: string) {
    try {
      const updated = await renameAiConversation(id, title)
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation.id === id ? { ...conversation, ...updated } : conversation,
        ),
      )
    } catch (err) {
      setError(errorMessage(err) || t('ai.renameFailed'))
      throw err
    }
  }

  async function handleDelete(conversation: AiConversation) {
    try {
      await deleteAiConversation(conversation.id)
      const remainingConversations = conversations.filter((item) => item.id !== conversation.id)
      setConversations(remainingConversations)
      if (conversation.id === activeId) {
        setError(null)
        const nextId = remainingConversations[0]?.id ?? null
        if (nextId) {
          setLoadingMessages(true)
          setActiveId(nextId)
        } else {
          setActiveId(null)
        }
      }
    } catch (err) {
      setError(errorMessage(err))
      throw err
    }
  }

  function pickSuggestion(text: string) {
    if (composerDisabled) return
    setInput(text)
    window.requestAnimationFrame(() => inputRef.current?.focus())
  }

  function changeTheme(next: 'light' | 'dark') {
    setTheme(next)
    applyColorScheme(next)
  }

  const composer = (
    <div className="ai-composer">
      {error ? (
        <p className="ai-error" role="alert">
          {error}
        </p>
      ) : null}
      {outOfQuota && !error ? (
        <p className="ai-limit" role="status">
          {t('ai.quotaReached')}
        </p>
      ) : null}
      {noTier && !outOfQuota && !error ? (
        <p className="ai-limit" role="status">
          {t('ai.noModel')}
        </p>
      ) : null}

      <form className="ai-composer-card" onSubmit={submit}>
        <div className="ai-composer-tabs" aria-hidden="true">
          <span className="ai-composer-tab is-active">
            <MessageIcon size={15} />
            {t('ai.chatTab')}
          </span>
        </div>

        <label className="sr-only" htmlFor="ai-input">
          {t('ai.placeholder')}
        </label>
        <textarea
          id="ai-input"
          className="ai-input"
          ref={inputRef}
          rows={1}
          maxLength={MAX_MESSAGE}
          value={input}
          placeholder={
            outOfQuota
              ? t('ai.quotaReached')
              : noTier
                ? t('ai.noModel')
                : t('ai.placeholder')
          }
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
          disabled={composerDisabled}
          aria-describedby="ai-notice"
        />

        <div className="ai-composer-row">
          <div className="ai-composer-tools">
            <AiModelPicker
              value={effectiveChoice}
              tiers={tiers}
              tempestLimit={tempestLimit}
              tempestRemaining={tempestRemaining}
              disabled={composerDisabled || sending}
              openUp={!showEmpty}
              onChange={setModelChoice}
            />
          </div>
          <div className="ai-composer-actions">
            <span className="ai-keyhint">{t('ai.hint')}</span>
            <button
              type="submit"
              className="ai-send"
              aria-label={sending ? t('ai.sendingButton') : t('ai.send')}
              title={sending ? t('ai.sendingButton') : t('ai.send')}
              disabled={composerDisabled || sending || input.trim() === ''}
            >
              {sending ? (
                <span className="ai-send-spinner" aria-hidden="true" />
              ) : (
                <ArrowUpIcon size={18} />
              )}
            </button>
          </div>
        </div>
      </form>
      <div className="ai-composer-foot">
        <p className="ai-notice" id="ai-notice">
          {t('ai.notice', { limit, tempestLimit })}
        </p>
      </div>
    </div>
  )

  return (
    <div className={`ai-app${sidebarOpen ? ' is-sidebar-open' : ''}`}>
      {sidebarOpen ? (
        <button
          type="button"
          className="ai-sidebar-overlay"
          aria-label={t('ai.closeSidebar')}
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <AiSidebar
        conversations={conversations}
        activeId={activeId}
        loading={loadingList}
        sending={sending}
        displayName={displayName || t('role.student')}
        roleLabel={roleLabel}
        theme={theme}
        onNewChat={newChat}
        onSelect={openConversation}
        onRename={handleRename}
        onDelete={handleDelete}
        onTheme={changeTheme}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="ai-main">
        <header className="ai-topbar">
          <button
            type="button"
            className="ai-icon-button ai-menu-button"
            aria-label={t('ai.openSidebar')}
            aria-controls="ai-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            <MenuIcon size={18} />
          </button>

          <div className="ai-topbar-heading">
            <span className="ai-topbar-eyebrow">{t('ai.eyebrow')}</span>
            <h1 className="ai-topbar-title">{activeTitle}</h1>
          </div>

          <div className="ai-topbar-right">
            {remaining !== null ? (
              <span className={`ai-quota${outOfQuota ? ' is-empty' : ''}`}>
                <span className="ai-quota-dot" aria-hidden="true" />
                {t('ai.quota', { remaining, limit })}
              </span>
            ) : null}
          </div>
        </header>

        <section className="ai-stage" aria-label={t('ai.title')}>
          {showEmpty ? (
            <AiEmptyState
              onPick={pickSuggestion}
              name={firstName(displayName) || undefined}
            >
              {composer}
            </AiEmptyState>
          ) : (
            <>
              <div className="ai-log" role="log" aria-live="polite" aria-busy={loading || sending}>
                {loading ? <p className="ai-status">{t('ai.loading')}</p> : null}

                {!loading &&
                  messages.map((message) => {
                    const tierConfig =
                      (message.tier &&
                        (tiers.find((tier) => tier.id === message.tier) ??
                          FALLBACK_TIERS.find((tier) => tier.id === message.tier))) ||
                      null
                    return (
                      <div
                        key={message.id}
                        className={`ai-message ai-message-${message.role}`}
                      >
                        {message.role === 'assistant' ? (
                          <span className="ai-avatar" aria-hidden="true">
                            <img src="/kaze-mark.png" alt="" className="ai-avatar-mark" />
                          </span>
                        ) : null}
                        <div className="ai-message-body">
                          {message.role === 'assistant' ? (
                            <div className="ai-message-role">
                              <span>{t('ai.assistant')}</span>
                              {message.tier ? (
                                <span className="ai-tier-tag">
                                  {tierConfig
                                    ? tierDisplayName(tierConfig)
                                    : tierDisplayName({ id: message.tier })}
                                </span>
                              ) : null}
                            </div>
                          ) : (
                            <span className="sr-only">{t('ai.you')}</span>
                          )}
                          {message.role === 'user' ? (
                            <div className="ai-bubble">{message.content}</div>
                          ) : (
                            <div className="ai-bubble">{renderRich(message.content)}</div>
                          )}
                        </div>
                      </div>
                    )
                  })}

                {sending ? (
                  <div className="ai-message ai-message-assistant">
                    <span className="ai-avatar" aria-hidden="true">
                      <img src="/kaze-mark.png" alt="" className="ai-avatar-mark" />
                    </span>
                    <div className="ai-message-body">
                      <div className="ai-message-role">
                        <span>{t('ai.assistant')}</span>
                        {resolvedTier ? (
                          <span className="ai-tier-tag">{tierDisplayName(resolvedTier)}</span>
                        ) : null}
                      </div>
                      <div className="ai-bubble ai-typing" role="status">
                        <span className="ai-typing-dots" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span className="sr-only">{t('ai.sending')}</span>
                      </div>
                    </div>
                  </div>
                ) : null}

                <div ref={endRef} />
              </div>

              <div className="ai-dock">{composer}</div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
