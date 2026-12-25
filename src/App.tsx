import { useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import {
  getMyState,
  signOut,
  completeOnboarding,
  updateItem,
  addSource,
  setSourceStatus,
  deleteSource,
  addMilestone,
  setMilestoneDone,
  deleteMilestone,
  setResearchQuestion,
  setDraftUrl,
  setShareProgress,
  setAdvisorOptIn,
  setSubjects,
  touchPresence,
  getMyAdvisorEligibility,
  getMyComments,
} from './lib/api'
import type { AppState } from './lib/types'
import { SetupScreen } from './components/SetupScreen'
import { LoginScreen } from './components/LoginScreen'
import { OnboardingScreen } from './components/OnboardingScreen'
import { Shell } from './components/Shell'
import { Dashboard } from './pages/Dashboard'
import { MyIa } from './pages/MyIa'
import { Subjects } from './pages/Subjects'
import { Subject } from './pages/Subject'
import { Leaderboard } from './pages/Leaderboard'
import { Advisor } from './pages/Advisor'
import { Admin } from './pages/Admin'
import { Settings } from './pages/Settings'
import { AiChat } from './pages/AiChat'

interface RouteState {
  name: 'dashboard' | 'my-ia' | 'subjects' | 'subject' | 'leaderboard' | 'advisor' | 'settings' | 'admin' | 'ai'
  subject: string | null
  tab: string | null
}

function parseRoute(): RouteState {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'my-ia') return { name: 'my-ia', subject: null, tab: parts[1] || null }
  if (parts[0] === 'subjects') {
    if (parts[1]) return { name: 'subject', subject: decodeURIComponent(parts[1]), tab: parts[2] || null }
    return { name: 'subjects', subject: null, tab: null }
  }
  if (parts[0] === 'leaderboard') return { name: 'leaderboard', subject: null, tab: null }
  if (parts[0] === 'ai') return { name: 'ai', subject: null, tab: null }
  if (parts[0] === 'advisor') return { name: 'advisor', subject: null, tab: null }
  if (parts[0] === 'settings') return { name: 'settings', subject: null, tab: null }
  if (parts[0] === 'admin') return { name: 'admin', subject: null, tab: null }
  return { name: 'dashboard', subject: null, tab: null }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function App() {
  const [session, setSession] = useState<any>(null)
  const [advisorEligible, setAdvisorEligible] = useState(false)
  const [openComments, setOpenComments] = useState(0)
  const [authLoading, setAuthLoading] = useState(true)
  const [state, setState] = useState<AppState | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [route, setRoute] = useState<RouteState>(parseRoute)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false)
      return
    }
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (!session) {
      setState(null)
      setAdvisorEligible(false)
      return
    }
    let active = true
    setBusy(true)
    setError(null)
    getMyState()
      .then((next) => {
        if (active) setState(next)
      })
      .catch((err) => {
        if (active) setError(errorMessage(err))
      })
      .finally(() => {
        if (active) setBusy(false)
      })
    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    if (!session) return
    let active = true
    getMyAdvisorEligibility()
      .then((eligibility) => {
        if (active) setAdvisorEligible(eligibility.allowlisted)
      })
      .catch(() => {
        if (active) setAdvisorEligible(false)
      })
    return () => {
      active = false
    }
  }, [session])

  useEffect(() => {
    const handler = () => {
      setRoute(parseRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handler)
    if (!window.location.hash) window.history.replaceState(null, '', '#/')
    return () => window.removeEventListener('hashchange', handler)
  }, [])

  useEffect(() => {
    if (!session) {
      setOpenComments(0)
      return
    }
    let active = true
    getMyComments()
      .then((list) => {
        if (active) {
          setOpenComments(list.filter((c) => !c.resolved).length)
        }
      })
      .catch(() => {
        if (active) setOpenComments(0)
      })
    return () => {
      active = false
    }
  }, [session, route.name])

  useEffect(() => {
    if (!session) return
    const beat = () => {
      touchPresence().catch(() => {})
    }
    beat()
    const timer = window.setInterval(beat, 30000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') beat()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [session])

  async function mutate(action: () => Promise<AppState>) {
    setBusy(true)
    setError(null)
    try {
      setState(await action())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (!isSupabaseConfigured) {
    return <SetupScreen />
  }

  if (authLoading) {
    return <LoadingScreen label="Memuat sesi..." />
  }

  if (!session) {
    return <LoginScreen />
  }

  if (!state) {
    return <LoadingScreen label="Memuat ruang kerja..." error={error} />
  }

  if (!state.profile.onboarding_completed) {
    return (
      <OnboardingScreen
        suggestedName={state.profile.suggested_name}
        busy={busy}
        error={error}
        onSubmit={(name) => mutate(() => completeOnboarding(name)) }
      />
    )
  }

  const displayName = state.profile.display_name

  const actions = {
    setResearchQuestion: (value: string) => mutate(() => setResearchQuestion(value)),
    setDraftUrl: (value: string) => mutate(() => setDraftUrl(value)),
    setShareProgress: (enabled: boolean) => mutate(() => setShareProgress(enabled)),
    setAdvisorOptIn: (enabled: boolean, bio: string, subject: string) =>
      mutate(() => setAdvisorOptIn(enabled, bio, subject)),
    setSubjects: (subjects: string[]) => mutate(() => setSubjects(subjects)),
    updateItem: (id: string, content: string, status: string) => mutate(() => updateItem(id, content, status)),
    addSource: (title: string, author: string, year: number | null, kind: string, status: string) =>
      mutate(() => addSource(title, author, year, kind, status)),
    setSourceStatus: (id: string, status: string) => mutate(() => setSourceStatus(id, status)),
    deleteSource: (id: string) => mutate(() => deleteSource(id)),
    addMilestone: (title: string, dueOn: string | null) => mutate(() => addMilestone(title, dueOn)),
    setMilestoneDone: (id: string, done: boolean) => mutate(() => setMilestoneDone(id, done)),
    deleteMilestone: (id: string) => mutate(() => deleteMilestone(id)),
    signOut: async () => {
      await signOut()
    },
  }

  if (route.name === 'ai') {
    return (
      <AiChat
        displayName={displayName}
        isAdvisor={state.profile.is_advisor}
        isSuperadmin={state.profile.is_superadmin}
      />
    )
  }

  return (
    <Shell
      displayName={displayName}
      email={session?.user?.email}
      isAdvisor={state.profile.is_advisor}
      isSuperadmin={state.profile.is_superadmin}
      advisorEligible={advisorEligible}
      advisorSubject={state.profile.advisor_subject}
      currentNav={route.name === 'subject' ? 'subjects' : route.name}
      openComments={openComments}
      viewKey={`${route.name}-${route.tab ?? ''}-${route.subject ?? ''}`}
      busy={busy}
      error={error}
      onSignOut={actions.signOut}
    >
      {route.name === 'my-ia' ? (
        <MyIa state={state} tab={route.tab} actions={actions} busy={busy} error={error} />
      ) : route.name === 'subjects' ? (
        <Subjects />
      ) : route.name === 'subject' && route.subject ? (
        <Subject subjectName={route.subject} state={state} actions={actions} busy={busy} error={error} />
      ) : route.name === 'leaderboard' ? (
        <Leaderboard />
      ) : route.name === 'advisor' ? (
        <Advisor state={state} advisorEligible={advisorEligible} />
      ) : route.name === 'settings' ? (
        <Settings state={state} actions={actions} email={session?.user?.email} advisorEligible={advisorEligible} />
      ) : route.name === 'admin' && state.profile.is_superadmin ? (
        <Admin />
      ) : (
        <Dashboard state={state} actions={actions} busy={busy} error={error} />
      )}
    </Shell>
  )
}

export function LoadingScreen({ label, error }: { label: string; error?: string | null }) {
  const [fast, setFast] = useState(false)
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <button
        type="button"
        className={`loading-ring${fast ? ' is-fast' : ''}`}
        onClick={() => setFast((value) => !value)}
        aria-label={fast ? 'Loading' : 'Loading'}
        title={fast ? 'Loading' : 'Loading'}
      >
        <span className="loading-ring-dash" aria-hidden="true" />
        <span className="loading-ring-spin" aria-hidden="true" />
        <img src="/logo-lkpd9.png" alt="" className="loading-logo" />
      </button>
      <p className="loading-label">{label}</p>
      <div className="skeleton-wrap loading-bars" aria-hidden="true">
        <span className="skeleton-bar is-wide" />
        <span className="skeleton-bar is-short" />
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </div>
  )
}