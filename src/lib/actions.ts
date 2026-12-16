import type { AppState } from './types'

export interface Actions {
  setResearchQuestion: (value: string) => void
  setDraftUrl: (value: string) => void
  setShareProgress: (enabled: boolean) => void
  setAdvisorOptIn: (enabled: boolean, bio: string, subject: string) => Promise<void>
  setSubjects: (subjects: string[]) => void
  updateItem: (id: string, content: string, status: string) => void
  addSource: (title: string, author: string, year: number | null, kind: string, status: string) => void
  setSourceStatus: (id: string, status: string) => void
  deleteSource: (id: string) => void
  addMilestone: (title: string, dueOn: string | null) => void
  setMilestoneDone: (id: string, done: boolean) => void
  deleteMilestone: (id: string) => void
  signOut: () => void | Promise<void>
}

export type { AppState }