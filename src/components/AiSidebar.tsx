import { useEffect, useMemo, useState } from 'react'
import { formatTimestamp, initials } from '../lib/format'
import { useLang } from '../lib/lang'
import type { AiConversation } from '../lib/types'
import {
  ArrowLeftIcon,
  CloseIcon,
  EditIcon,
  MessageIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  TrashIcon,
} from './icons'

interface Props {
  conversations: AiConversation[]
  activeId: string | null
  loading: boolean
  sending: boolean
  displayName: string
  roleLabel: string
  theme: 'light' | 'dark'
  onNewChat: () => void
  onSelect: (id: string) => void
  onRename: (id: string, title: string) => Promise<void>
  onDelete: (conversation: AiConversation) => Promise<void>
  onTheme: (theme: 'light' | 'dark') => void
  onClose?: () => void
}

export function AiSidebar({
  conversations,
  activeId,
  loading,
  sending,
  displayName,
  roleLabel,
  theme,
  onNewChat,
  onSelect,
  onRename,
  onDelete,
  onTheme,
  onClose,
}: Props) {
  const { t } = useLang()
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftTitle, setDraftTitle] = useState('')
  const [savingId, setSavingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (editingId && !conversations.some((conversation) => conversation.id === editingId)) {
      setEditingId(null)
    }
  }, [conversations, editingId])

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      needle
        ? conversations.filter((conversation) =>
            conversation.title.toLowerCase().includes(needle),
          )
        : conversations,
    [conversations, needle],
  )

  function startRename(conversation: AiConversation) {
    setEditingId(conversation.id)
    setDraftTitle(conversation.title)
  }

  async function saveRename(conversation: AiConversation) {
    if (savingId === conversation.id) return
    const nextTitle = draftTitle.trim()
    if (!nextTitle || nextTitle === conversation.title) {
      setEditingId(null)
      return
    }
    setSavingId(conversation.id)
    try {
      await onRename(conversation.id, nextTitle)
      setEditingId(null)
    } catch {
      // The page surfaces the error; keep the field open so the title can be fixed.
    } finally {
      setSavingId(null)
    }
  }

  async function removeConversation(conversation: AiConversation) {
    if (deletingId) return
    if (!window.confirm(t('ai.deleteConfirm', { title: conversation.title }))) return
    setDeletingId(conversation.id)
    try {
      await onDelete(conversation)
    } catch {
      // The page surfaces the error.
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <aside className="ai-sidebar" id="ai-sidebar" aria-label={t('ai.title')}>
      <div className="ai-side-head">
        <a className="ai-brand" href="#/" aria-label={t('ai.back')}>
          <img src="/logo-lkpd9.png" alt="" className="ai-brand-logo" />
          <span className="ai-brand-copy">
            <strong>LKPD9</strong>
            <small>{t('ai.title')}</small>
          </span>
        </a>
        {onClose ? (
          <button
            type="button"
            className="ai-icon-button ai-side-close"
            aria-label={t('ai.closeSidebar')}
            onClick={onClose}
          >
            <CloseIcon size={17} />
          </button>
        ) : null}
      </div>

      <button
        type="button"
        className="ai-new-chat"
        onClick={onNewChat}
        disabled={sending}
      >
        <PlusIcon size={16} />
        <span>{t('ai.newChat')}</span>
      </button>

      <label className="ai-session-search">
        <SearchIcon size={15} />
        <span className="sr-only">{t('ai.searchSessions')}</span>
        <input
          type="search"
          value={query}
          placeholder={t('ai.searchSessions')}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      <div className="ai-sessions-label">{t('ai.sessions')}</div>

      <nav className="ai-sessions" aria-label={t('ai.sessions')}>
        {loading ? (
          <p className="ai-sessions-empty">{t('ai.loading')}</p>
        ) : filtered.length === 0 ? (
          <p className="ai-sessions-empty">
            {needle ? t('ai.noSearchResults') : t('ai.noSessions')}
          </p>
        ) : (
          filtered.map((conversation) => {
            const active = conversation.id === activeId
            if (editingId === conversation.id) {
              return (
                <form
                  key={conversation.id}
                  className="ai-session-edit"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void saveRename(conversation)
                  }}
                >
                  <input
                    autoFocus
                    maxLength={120}
                    value={draftTitle}
                    aria-label={t('ai.renamePlaceholder')}
                    placeholder={t('ai.renamePlaceholder')}
                    disabled={savingId === conversation.id}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    onBlur={() => void saveRename(conversation)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        setEditingId(null)
                      }
                    }}
                  />
                </form>
              )
            }
            return (
              <div
                key={conversation.id}
                className={`ai-session${active ? ' is-active' : ''}`}
              >
                <button
                  type="button"
                  className="ai-session-open"
                  aria-current={active ? 'true' : undefined}
                  title={conversation.title}
                  onClick={() => onSelect(conversation.id)}
                >
                  <MessageIcon size={15} />
                  <span className="ai-session-text">
                    <span className="ai-session-title">{conversation.title}</span>
                    {conversation.updated_at ? (
                      <span className="ai-session-time">
                        {formatTimestamp(conversation.updated_at)}
                      </span>
                    ) : null}
                  </span>
                </button>
                <span className="ai-session-actions">
                  <button
                    type="button"
                    className="ai-icon-button"
                    aria-label={`${t('ai.rename')}: ${conversation.title}`}
                    title={t('ai.rename')}
                    disabled={sending}
                    onClick={() => startRename(conversation)}
                  >
                    <EditIcon size={14} />
                  </button>
                  <button
                    type="button"
                    className="ai-icon-button ai-icon-danger"
                    aria-label={`${t('ai.delete')}: ${conversation.title}`}
                    title={t('ai.delete')}
                    disabled={sending || deletingId === conversation.id}
                    onClick={() => void removeConversation(conversation)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </span>
              </div>
            )
          })
        )}
      </nav>

      <div className="ai-side-foot">
        <a className="ai-back-link" href="#/">
          <ArrowLeftIcon size={15} />
          <span>{t('ai.back')}</span>
        </a>

        <div className="ai-theme-toggle" role="group" aria-label={t('ai.theme')}>
          <button
            type="button"
            aria-pressed={theme === 'light'}
            onClick={() => onTheme('light')}
          >
            <SunIcon size={14} />
            <span>{t('ai.themeLight')}</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === 'dark'}
            onClick={() => onTheme('dark')}
          >
            <MoonIcon size={14} />
            <span>{t('ai.themeDark')}</span>
          </button>
        </div>

        <a className="ai-user" href="#/settings">
          <span className="ai-user-avatar" aria-hidden="true">
            {initials(displayName)}
          </span>
          <span className="ai-user-copy">
            <span className="ai-user-name">{displayName}</span>
            <span className="ai-user-role">{roleLabel}</span>
          </span>
        </a>
      </div>
    </aside>
  )
}
