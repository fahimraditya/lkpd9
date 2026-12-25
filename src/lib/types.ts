export type ItemStatus = 'todo' | 'in_progress' | 'done'
export type SourceStatus = 'to_read' | 'reading' | 'read'
export type SourceKind = 'book' | 'article' | 'journal' | 'web' | 'other'

export interface Profile {
  display_name: string
  suggested_name: string
  onboarding_completed: boolean
  share_progress: boolean
  is_advisor: boolean
  is_superadmin: boolean
  advisor_bio: string
  advisor_subject: string
  advisor_subjects: string[]
  last_seen_at: string | null
  showcase_subjects: string[]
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
  subjects: string[]
  showcase_subjects: string[]
  last_seen_at: string | null
  online: boolean
  overall: number
}

export interface Consultation {
  id: string
  advisor_id: string | null
  mentee_id: string
  mentee_name: string
  advisor_name: string
  subject: string
  topic: string | null
  message: string
  status: 'open' | 'answered' | 'closed'
  reply_count: number
  replies: AdvisorMessage[]
  created_at: string
  updated_at: string
}

/** @deprecated Legacy application shape; consultations replaced it. */
export interface AdvisorRequest {
  id: string
  advisor_id: string
  mentee_id: string
  advisor_name: string
  mentee_name: string
  message: string
  topic: string | null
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

export interface ShowcaseSlot {
  id: string
  advisor_id: string
  advisor_name: string
  subject: string
  slot: 'utama' | 'backup1' | 'backup2'
  rq_title: string
  intro_summary: string | null
  theory_summary: string | null
  formula_summary: string | null
  methods_summary: string | null
  sources_summary: string | null
  appendix_summary: string | null
  storage_path: string | null
  file_name: string | null
  file_size: number | null
  published: boolean
  updated_at: string
}

export interface ShowcaseView extends StudentState {
  showcase: ShowcaseSlot
}

export interface AppEraInfo {
  era: 'drafting' | 'supervisor' | 'golden'
  era_ends_at: string | null
  updated_at: string | null
}

export interface AdminProfile {
  user_id: string
  display_name: string
  email: string
  is_advisor: boolean
  is_superadmin: boolean
  subjects: string[]
  last_seen_at: string | null
  online: boolean
  published_count: number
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

export type AiTierId = 'breeze' | 'gale' | 'tempest'

export interface AiConversation {
  id: string
  title: string
  created_at?: string
  updated_at?: string
  message_count?: number
}

export interface AiMessage {
  id: string
  conversation_id?: string | null
  role: 'user' | 'assistant'
  content: string
  created_at: string
  tier?: AiTierId | null
}

export interface AiTierConfig {
  id: AiTierId
  name: string
  available: boolean
}

export interface AiConfig {
  tiers: AiTierConfig[]
  defaultTier: AiTierId | null
  dailyLimit: number
  tempestLimit: number
  remaining: number | null
  tempestRemaining: number | null
}

export interface AiReply {
  reply: string
  tier: AiTierId
  tierName: string
  remaining: number
  limit: number
  tempestLimit: number
  tempestRemaining: number
  conversationId: string
  conversationTitle: string
}
