import { supabase } from './supabase'
import type {
  AppState,
  LeaderboardRow,
  TopAdvisorRow,
  ActiveUserRow,
  AdvisorEligibility,
  ActivityDay,
  AdvisorSummary,
  Consultation,
  ShowcaseSlot,
  ShowcaseView,
  AppEraInfo,
  AdminProfile,
  AdvisorStudent,
  ItemComment,
  StudentState,
  AiConfig,
  AiConversation,
  AiMessage,
  AiReply,
  AiTierId,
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

export async function createConsultation(
  subject: string,
  topic: string,
  message: string,
): Promise<Consultation> {
  return rpc<Consultation>('create_consultation', {
    p_subject: subject,
    p_topic: topic,
    p_message: message,
  })
}

export async function listMyConsultations(): Promise<Consultation[]> {
  return rpc<Consultation[]>('list_my_consultations')
}

export async function listAdvisorConsultations(): Promise<Consultation[]> {
  return rpc<Consultation[]>('list_advisor_consultations')
}

export async function getConsultation(id: string): Promise<Consultation> {
  return rpc<Consultation>('get_consultation', { p_request_id: id })
}

export async function replyConsultation(
  id: string,
  body: string,
): Promise<Consultation> {
  return rpc<Consultation>('reply_consultation', {
    p_request_id: id,
    p_body: body,
  })
}

export async function closeConsultation(id: string): Promise<Consultation> {
  return rpc<Consultation>('close_consultation', { p_request_id: id })
}

export async function touchPresence(): Promise<{ last_seen_at: string }> {
  return rpc<{ last_seen_at: string }>('touch_presence')
}

function slugifySubject(subject: string): string {
  return subject
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export async function uploadShowcasePdf(
  subject: string,
  slot: string,
  file: File,
): Promise<ShowcaseSlot> {
  const client = requireClient()
  const { data: userData } = await client.auth.getUser()
  const uid = userData.user?.id
  if (!uid) throw new Error('Sesi tidak ditemukan.')
  const path = `${uid}/${slugifySubject(subject)}__${slot}.pdf`
  const { error } = await client.storage
    .from('advisor-pdfs')
    .upload(path, file, { upsert: true, contentType: 'application/pdf' })
  if (error) throw new Error(error.message)
  return rpc<ShowcaseSlot>('register_showcase_file', {
    p_subject: subject,
    p_slot: slot,
    p_file_name: file.name,
    p_file_size: file.size,
  })
}

export async function signedShowcaseUrl(path: string): Promise<string> {
  const { data, error } = await requireClient()
    .storage.from('advisor-pdfs')
    .createSignedUrl(path, 3600)
  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? 'Gagal membuat tautan dokumen.')
  }
  return data.signedUrl
}

export async function removeShowcaseFile(
  subject: string,
  slot: string,
): Promise<ShowcaseSlot> {
  const client = requireClient()
  const { data: userData } = await client.auth.getUser()
  const uid = userData.user?.id
  if (uid) {
    await client.storage
      .from('advisor-pdfs')
      .remove([`${uid}/${slugifySubject(subject)}__${slot}.pdf`])
  }
  return rpc<ShowcaseSlot>('clear_showcase_file', {
    p_subject: subject,
    p_slot: slot,
  })
}

export async function saveShowcaseSummary(
  subject: string,
  slot: string,
  fields: {
    rq_title: string
    intro_summary: string
    theory_summary: string
    formula_summary: string
    methods_summary: string
    sources_summary: string
    appendix_summary: string
  },
): Promise<ShowcaseSlot> {
  return rpc<ShowcaseSlot>('save_showcase_summary', {
    p_subject: subject,
    p_slot: slot,
    p_rq_title: fields.rq_title,
    p_intro: fields.intro_summary,
    p_theory: fields.theory_summary,
    p_formula: fields.formula_summary,
    p_methods: fields.methods_summary,
    p_sources: fields.sources_summary,
    p_appendix: fields.appendix_summary,
  })
}

export async function setShowcasePublished(
  subject: string,
  slot: string,
  enabled: boolean,
  advisorId?: string,
): Promise<ShowcaseSlot> {
  return rpc<ShowcaseSlot>('set_showcase_published', {
    p_subject: subject,
    p_slot: slot,
    p_enabled: enabled,
    p_advisor_id: advisorId ?? null,
  })
}

export async function listMyShowcases(): Promise<ShowcaseSlot[]> {
  return rpc<ShowcaseSlot[]>('list_my_showcases')
}

export async function listAdvisorShowcases(
  advisorId: string,
  subject: string,
): Promise<ShowcaseSlot[]> {
  return rpc<ShowcaseSlot[]>('list_advisor_showcases', {
    p_advisor_id: advisorId,
    p_subject: subject,
  })
}

export async function listAllShowcasesAdmin(): Promise<ShowcaseSlot[]> {
  return rpc<ShowcaseSlot[]>('list_all_showcases_admin')
}

export async function getShowcaseView(
  advisorId: string,
  subject: string,
  slot: string,
): Promise<ShowcaseView> {
  return rpc<ShowcaseView>('get_advisor_showcase', {
    p_advisor_id: advisorId,
    p_subject: subject,
    p_slot: slot,
  })
}

export async function getAppEra(): Promise<AppEraInfo> {
  return rpc<AppEraInfo>('get_app_era')
}

export async function setAppEra(era: string, endsOn: string | null): Promise<AppEraInfo> {
  return rpc<AppEraInfo>('set_app_era', { p_era: era, p_ends_on: endsOn })
}

export async function listProfilesAdmin(): Promise<AdminProfile[]> {
  return rpc<AdminProfile[]>('list_profiles_admin')
}

export async function setAdvisorSubjectsAdmin(
  userId: string,
  subjects: string[],
): Promise<AdminProfile[]> {
  return rpc<AdminProfile[]>('set_advisor_subjects_admin', {
    p_user_id: userId,
    p_subjects: subjects,
  })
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

export async function getAiConversations(): Promise<AiConversation[]> {
  return rpc<AiConversation[]>('list_ai_conversations')
}

export async function getAiMessages(conversationId: string, limit = 50): Promise<AiMessage[]> {
  return rpc<AiMessage[]>('get_ai_messages', {
    p_conversation_id: conversationId,
    p_limit: limit,
  })
}

export async function renameAiConversation(
  conversationId: string,
  title: string,
): Promise<AiConversation> {
  return rpc<AiConversation>('rename_ai_conversation', {
    p_id: conversationId,
    p_title: title,
  })
}

export async function deleteAiConversation(conversationId: string): Promise<boolean> {
  return rpc<boolean>('delete_ai_conversation', { p_id: conversationId })
}

export async function clearAiMessages(): Promise<number> {
  return rpc<number>('clear_ai_messages')
}

async function aiRequest(
  message: string,
  tier: AiTierId,
  conversationId: string | null,
): Promise<AiReply> {
  const client = requireClient()
  const { data } = await client.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sesi berakhir — silakan masuk lagi.')
  const url = `${import.meta.env.VITE_SUPABASE_URL as string}/functions/v1/ai-chat`
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message, tier, conversationId }),
  })
  const payload = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(payload?.message || 'AI gagal menjawab. Coba lagi.')
  }
  return payload as AiReply
}

export async function getAiConfig(): Promise<AiConfig> {
  const client = requireClient()
  const { data } = await client.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sesi berakhir — silakan masuk lagi.')
  const url = `${import.meta.env.VITE_SUPABASE_URL as string}/functions/v1/ai-chat`
  const res = await fetch(url, {
    headers: {
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
      Authorization: `Bearer ${token}`,
    },
  })
  const payload = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(payload?.message || 'AI gagal dimuat. Coba lagi.')
  }
  return payload as AiConfig
}

export async function sendAiMessage(
  message: string,
  tier: AiTierId,
  conversationId: string | null,
): Promise<AiReply> {
  return aiRequest(message, tier, conversationId)
}