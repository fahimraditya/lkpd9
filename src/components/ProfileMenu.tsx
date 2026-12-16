import { useId, useRef, useState } from 'react'
import { initials } from '../lib/format'
import { BookIcon, LogoutIcon, SlidersIcon, UsersIcon } from './icons'
import { useLang } from '../lib/lang'

interface Props {
  displayName: string
  initialsName?: string
  roleLabel: string
  isAdvisor: boolean
  email?: string
  detail?: string
  compact?: boolean
  onSignOut: () => void
}

export function ProfileMenu({
  displayName,
  initialsName,
  roleLabel,
  isAdvisor,
  email,
  detail,
  compact = false,
  onSignOut,
}: Props) {
  const { t } = useLang()
  const panelRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const anchorName = `--profile-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  function toggle() {
    const panel = panelRef.current
    if (!panel) return
    if (panel.matches(':popover-open')) panel.hidePopover()
    else panel.showPopover({ source: triggerRef.current ?? undefined })
  }

  function closePanel(refocus: boolean) {
    panelRef.current?.hidePopover()
    if (refocus) triggerRef.current?.focus()
  }

  return (
    <div
      className="profile-wrap"
      style={{ '--profile-anchor': anchorName } as React.CSSProperties}
    >
      <button
        ref={triggerRef}
        type="button"
        className={compact ? 'profile-trigger is-compact' : 'profile-trigger'}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={compact ? `Menu profil ${displayName}` : undefined}
        onClick={toggle}
      >
        <span className="avatar" aria-hidden="true">
          {initials(initialsName ?? displayName)}
        </span>
        {!compact ? (
          <>
            <span className="profile-trigger-text">
              <span className="user-name">{displayName}</span>
              <span className="user-role">{roleLabel}</span>
            </span>
            <span className="profile-chevron" aria-hidden="true">
              ▾
            </span>
          </>
        ) : null}
      </button>

      <div
        ref={panelRef}
        popover="auto"
        className={compact ? 'profile-popup is-below' : 'profile-popup'}
        aria-label="Menu profil"
        onToggle={(event) =>
          setOpen(event.currentTarget.matches(':popover-open'))
        }
      >
        <div className="profile-popup-head">
          <span className="avatar" aria-hidden="true">
            {initials(initialsName ?? displayName)}
          </span>
          <div>
            <p className="user-name">{displayName}</p>
            <p className="user-role">
              {roleLabel}
              {detail ? ` · ${detail}` : ''}
            </p>
            {email ? <p className="profile-email">{email}</p> : null}
          </div>
        </div>

        <nav className="profile-popup-nav" aria-label="Menu profil">
          <a href="#/settings" onClick={() => closePanel(false)}>
            <SlidersIcon size={17} /> {t('menu.settings')}
          </a>
          <a href="#/my-ia" onClick={() => closePanel(false)}>
            <BookIcon size={17} /> My IA
          </a>
          <a href="#/advisor" onClick={() => closePanel(false)}>
            <UsersIcon size={17} />{' '}
            {isAdvisor ? 'Meet Your Client' : 'Call My Advisor'}
          </a>
        </nav>

        <div className="profile-popup-foot">
          <button
            className="logout-button"
            type="button"
            onClick={() => {
              closePanel(false)
              onSignOut()
            }}
          >
            <LogoutIcon size={17} /> {t('menu.logout')}
          </button>
        </div>
      </div>
    </div>
  )
}
