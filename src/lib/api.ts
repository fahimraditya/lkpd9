import { supabase } from './supabase'
import type {
  AppState,
  LeaderboardRow,
  TopAdvisorRow,
  ActiveUserRow,
  AdvisorEligibility,
  ActivityDay,
  AdvisorSummary,
  AdvisorRequest,
  AdvisorMessage,
  AdvisorStudent,
  ItemComment,
  StudentState,
} from './types'

function requireClient() {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi.')
  return supabase
}

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const client = requireClient()
  const { data, error } = await client.rpc(name, args)
  if (error) throw new Error(error.message)
  return data as T
}

export async function getMyState(): Promise<AppState> {
  return rpc<AppState>('get_my_state')
}

export async function completeOnboarding(displayName: string): Promise<AppState> {
  return rpc<AppState>('complete_onboarding', { p_display_name: displayName })
}

export async function updateItem(itemId: string, content: string, status: string): Promise<AppState> {
  return rpc<AppState>('update_item', { p_item_id: itemId, p_content: content, p_status: status })
}

export async function addSource(
  title: string,
  author: string,
  year: number | null,
  kind: string,
  status: string,
): Promise<AppState> {
  return rpc<AppState>('add_source', {
    p_title: title,
    p_author: author,
    p_year: year,
    p_kind: kind,
    p_status: status,
  })
}

export async function setSourceStatus(sourceId: string, status: string): Promise<AppState> {
  return rpc<AppState>('set_source_status', { p_source_id: sourceId, p_status: status })
}

export async function deleteSource(sourceId: string): Promise<AppState> {
  return rpc<AppState>('delete_source', { p_source_id: sourceId })
}

export async function addMilestone(title: string, dueOn: string | null): Promise<AppState> {
  return rpc<AppState>('add_milestone', { p_title: title, p_due_on: dueOn })
}

export async function setMilestoneDone(milestoneId: string, done: boolean): Promise<AppState> {
  return rpc<AppState>('set_milestone_done', { p_milestone_id: milestoneId, p_done: done })
}

export async function deleteMilestone(milestoneId: string): Promise<AppState> {
  return rpc<AppState>('delete_milestone', { p_milestone_id: milestoneId })
}

export async function signInWithGoogle(): Promise<void> {
  const client = requireClient()
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin },
  })
  if (error) throw new Error(error.message)
}

export async function signOut(): Promise<void> {
  const client = requireClient()
  const { error } = await client.auth.signOut()
  if (error) throw new Error(error.message)
}

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  return rpc<LeaderboardRow[]>('get_leaderboard')
}

export async function getTopAdvisors(
  subject: string | null = null,
): Promise<TopAdvisorRow[]> {
  return rpc<TopAdvisorRow[]>('get_top_advisors', { p_subject: subject })
}

export async function getActiveUsers(
  subject: string | null = null,
): Promise<ActiveUserRow[]> {
  return rpc<ActiveUserRow[]>('get_active_users', { p_subject: subject })
}

export async function getMyAdvisorEligibility(): Promise<AdvisorEligibility> {
  return rpc<AdvisorEligibility>('get_my_advisor_eligibility')
}

export async function getActivity7d(): Promise<ActivityDay[]> {
  return rpc<ActivityDay[]>('get_activity_7d')
}

export async function setResearchQuestion(value: string): Promise<AppState> {
  return rpc<AppState>('set_research_question', { p_value: value })
}

export async function setDraftUrl(value: string): Promise<AppState> {
  return rpc<AppState>('set_draft_url', { p_value: value })
}

export async function setShareProgress(enabled: boolean): Promise<AppState> {
  return rpc<AppState>('set_share_progress', { p_enabled: enabled })
}

export async function setAdvisorOptIn(enabled: boolean, bio: string, subject: string): Promise<AppState> {
  return rpc<AppState>('set_advisor_opt_in', { p_enabled: enabled, p_bio: bio, p_subject: subject })
}

export async function setSubjects(value: string[]): Promise<AppState> {
  return rpc<AppState>('set_subjects', { p_subjects: value })
}

export async function getAdvisors(): Promise<AdvisorSummary[]> {
  return rpc<AdvisorSummary[]>('get_advisors')
}

export async function requestAdvisor(advisorId: string, message: string): Promise<{ id: string }> {
  return rpc<{ id: string }>('request_advisor', { p_advisor_id: advisorId, p_message: message })
}

export async function getMyAdvisorRequests(): Promise<AdvisorRequest[]> {
  return rpc<AdvisorRequest[]>('get_my_advisor_requests')
}

export async function getAdvisorInbox(): Promise<AdvisorRequest[]> {
  return rpc<AdvisorRequest[]>('get_advisor_inbox')
}

export async function respondAdvisorRequest(requestId: string, status: string): Promise<{ ok: boolean }> {
  return rpc<{ ok: boolean }>('respond_advisor_request', { p_request_id: requestId, p_status: status })
}

export async function getAdvisorMessages(requestId: string): Promise<AdvisorMessage[]> {
  return rpc<AdvisorMessage[]>('get_advisor_messages', { p_request_id: requestId })
}

export async function sendAdvisorMessage(requestId: string, body: string): Promise<{ ok: boolean }> {
  return rpc<{ ok: boolean }>('send_advisor_message', { p_request_id: requestId, p_body: body })
}

export async function getAdvisorStudents(): Promise<AdvisorStudent[]> {
  return rpc<AdvisorStudent[]>('get_advisor_students')
}

export async function getStudentWorkspace(studentId: string): Promise<StudentState> {
  return rpc<StudentState>('get_student_workspace', { p_student_id: studentId })
}

export async function getMyComments(): Promise<ItemComment[]> {
  return rpc<ItemComment[]>('get_my_comments')
}

export async function addItemComment(itemId: string, body: string): Promise<ItemComment[]> {
  return rpc<ItemComment[]>('add_item_comment', { p_item_id: itemId, p_body: body })
}

export async function setCommentResolved(commentId: string, resolved: boolean): Promise<ItemComment[]> {
  return rpc<ItemComment[]>('set_comment_resolved', { p_comment_id: commentId, p_resolved: resolved })
}