export type ItemStatus = 'todo' | 'in_progress' | 'done'
export type SourceStatus = 'to_read' | 'reading' | 'read'
export type SourceKind = 'book' | 'article' | 'journal' | 'web' | 'other'

export interface Profile {
  display_name: string
  suggested_name: string
  onboarding_completed: boolean
  share_progress: boolean
  is_advisor: boolean
  advisor_bio: string
  advisor_subject: string
}

export interface FrameworkItem {
  id: string
  section_id: string
  item_key: string
  position: number
  title: string
  content: string
  status: ItemStatus
  is_required: boolean
  updated_at: string
}

export interface FrameworkSection {
  id: string
  position: number
  title: string
  description: string
  is_core: boolean
  items: FrameworkItem[]
}

export interface Source {
  id: string
  title: string
  author: string
  year: number | null
  kind: SourceKind
  status: SourceStatus
  created_at: string
}

export interface Milestone {
  id: string
  title: string
  due_on: string | null
  status: 'pending' | 'done'
  completed_at: string | null
  created_at: string
}

export interface ProgressEvent {
  id: string
  event_type: string
  summary: string
  created_at: string
}

export interface Progress {
  overall: number
  framework_percent: number
  sources_percent: number
  sources_read: number
  source_target: number
  completed_required: number
  total_required: number
}

export interface NextAction {
  kind: 'item' | 'milestone' | 'review'
  title: string
  copy: string
  cta_label: string
  href: string
}

export interface Deadline {
  id: string
  title: string
  due_on: string
}

export interface Workspace {
  id: string
  title: string
  subject: string
  subjects: string[]
  created_at: string
  updated_at: string
  research_question: string
  stage: string
  stage_section_id: string | null
  progress: Progress
  draft_url: string | null
  next_action: NextAction
  nearest_deadline: Deadline | null
  sections: FrameworkSection[]
  sources: Source[]
  milestones: Milestone[]
  events: ProgressEvent[]
}

export interface AppState {
  profile: Profile
  workspace: Workspace | null
}

export interface LeaderboardRow {
  display_name: string
  subject: string
  subjects: string[]
  overall: number
  completed_required: number
  total_required: number
  updated_at: string
}

export interface AdvisorEligibility {
  allowlisted: boolean
  is_advisor: boolean
  advisor_subject: string
}

export interface ActivityDay {
  date: string
  count: number
}

export interface TopAdvisorRow {
  display_name: string
  advisor_subject: string
  subject: string
  bio: string
  overall: number
  students_helped: number
}

export interface ActiveUserRow {
  display_name: string
  subject: string
  subjects: string[]
  overall: number
  active_events_30d: number
  completed_required: number
  total_required: number
  updated_at: string
}

export interface AdvisorSummary {
  user_id: string
  display_name: string
  bio: string
  subject: string
  overall: number
}

export interface AdvisorRequest {
  id: string
  advisor_id: string
  mentee_id: string
  advisor_name: string
  mentee_name: string
  message: string
  status: 'pending' | 'accepted' | 'rejected'
  created_at: string
}

export interface AdvisorMessage {
  id: string
  sender_id: string
  sender_name: string
  body: string
  created_at: string
}

export interface AdvisorStudent {
  user_id: string
  display_name: string
  subject: string
  subjects: string[]
  overall: number
  completed_required: number
  total_required: number
  updated_at: string
  open_comments: number
}

export interface ItemComment {
  id: string
  item_id: string
  body: string
  author_name: string
  resolved: boolean
  created_at: string
}

export interface StudentState {
  profile: Profile
  workspace: Workspace | null
  comments: ItemComment[]
}
