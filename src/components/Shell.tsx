import { useEffect, useState } from 'react'
import { formatTopbarDate } from '../lib/format'
import { useLang, type StrKey } from '../lib/lang'
import { ProfileMenu } from './ProfileMenu'
import {
  BookIcon,
  DashboardIcon,
  LayersIcon,
  MenuIcon,
  SlidersIcon,
  SparkIcon,
  TrophyIcon,
  UsersIcon,
} from './icons'

interface Props {
  displayName: string
  email?: string
  isAdvisor: boolean
  isSuperadmin?: boolean
  advisorEligible?: boolean
  advisorSubject: string
  currentNav?: string
  openComments?: number
  viewKey?: string
  busy: boolean
  error: string | null
  onSignOut: () => void
  children: React.ReactNode
}

const NAV: { key: string; href: string; labelKey: StrKey; Icon: typeof BookIcon }[] = [
  { key: 'dashboard', href: '#/', labelKey: 'nav.dashboard', Icon: DashboardIcon },
  { key: 'my-ia', href: '#/my-ia', labelKey: 'nav.myia', Icon: BookIcon },
  { key: 'subjects', href: '#/subjects', labelKey: 'nav.subject', Icon: LayersIcon },
  { key: 'leaderboard', href: '#/leaderboard', labelKey: 'nav.leaderboard', Icon: TrophyIcon },
  { key: 'ai', href: '#/ai', labelKey: 'nav.ai', Icon: SparkIcon },
  { key: 'advisor', href: '#/advisor', labelKey: 'nav.myia', Icon: UsersIcon },
]

export function Shell({
  displayName,
  email,
  isAdvisor,
  isSuperadmin = false,
  advisorEligible,
  advisorSubject,
  currentNav,
  viewKey,
  openComments = 0,
  busy,
  error,
  onSignOut,
  children,
}: Props) {
  const { t } = useLang()
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    document.body.classList.toggle('menu-open', menuOpen)
    return () => document.body.classList.remove('menu-open')
  }, [menuOpen])

  useEffect(() => {
    setMenuOpen(false)
  }, [currentNav])
  const roleLabel = isSuperadmin
    ? t('advisor.superadmin')
    : isAdvisor
      ? 'Advisor'
      : t('role.student')
  const profileName = isAdvisor || isSuperadmin ? 'Advisor' : displayName
  const advisorArea = isAdvisor || isSuperadmin || !!advisorEligible
  const detail = isAdvisor
    ? advisorSubject || undefined
    : undefined
  return (
    <div className="app">
      {menuOpen ? (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Tutup menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
      <aside id="sidebar" className="sidebar" data-open={menuOpen ? 'true' : 'false'}>
        <div className="brand">
          <img src="/logo-lkpd9.png" alt="" className="brand-logo" />
          <div className="brand-text">
            <span className="brand-name">LKPD9</span>
            <span className="brand-rule" />
            <span className="brand-sub">
              Lembaga Kelancaran
              <br />
              PD 09
            </span>
          </div>
        </div>
        <nav className="nav" aria-label="Navigasi utama" onClick={() => setMenuOpen(false)}>
          <span className="nav-label">Menu</span>
          {NAV.map(({ key, href, labelKey, Icon }) => (
            <a
              key={key}
              className="nav-link"
              href={href}
              data-nav={key}
              aria-current={currentNav === key ? 'page' : undefined}
            >
              <Icon />{' '}
              {key === 'advisor'
                ? advisorArea
                  ? 'Meet Your Client'
                  : 'Call My Advisor'
                : t(labelKey)}
              {key === 'my-ia' && openComments > 0 ? (
                <span className="nav-badge" aria-hidden="true">
                  {openComments}
                </span>
              ) : null}
            </a>
          ))}
          {isSuperadmin ? (
            <a
              className="nav-link"
              href="#/admin"
              data-nav="admin"
              aria-current={currentNav === 'admin' ? 'page' : undefined}
            >
              <SlidersIcon /> {t('nav.admin')}
            </a>
          ) : null}
        </nav>
        <div className="sidebar-foot">
          <ProfileMenu
            displayName={profileName}
            initialsName={displayName}
            roleLabel={roleLabel}
            isAdvisor={advisorArea}
            detail={detail}
            email={email}
            onSignOut={onSignOut}
          />
        </div>
      </aside>

      <div className="shell">
        <header className="topbar">
          <div className="topbar-inner">
            <button
              type="button"
              className="menu-button"
              aria-expanded={menuOpen}
              aria-controls="sidebar"
              aria-label="Menu"
              onClick={() => setMenuOpen((value) => !value)}
            >
              <MenuIcon size={19} /> Menu
            </button>
            <span className="topbar-page">LKPD9</span>
            <span className="topbar-date">{formatTopbarDate()}</span>
            <ProfileMenu
              displayName={profileName}
            initialsName={displayName}
              roleLabel={roleLabel}
              isAdvisor={advisorArea}
              detail={detail}
              email={email}
              compact
              onSignOut={onSignOut}
            />
          </div>
        </header>
        <main>
          <div className="view" key={viewKey}>
            {busy ? <p className="hint">Menyimpan...</p> : null}
            {error ? <p className="form-error">{error}</p> : null}
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}