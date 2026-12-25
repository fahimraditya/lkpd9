import { readFileSync } from 'node:fs'

// Supabase Admin CLI: apply migration files directly from disk (no manual
// SQL transcription), inspect/apply auth URL configuration, and verify
// production objects. Requires SUPABASE_ACCESS_TOKEN (personal access token
// from dashboard -> Account Settings -> Access Tokens). Never prints it.
//
// Usage:
//   bun scripts/supabase-admin.ts check
//   bun scripts/supabase-admin.ts apply supabase/migrations/<file>.sql
//   bun scripts/supabase-admin.ts auth-get
//   bun scripts/supabase-admin.ts auth-set --site-url https://site
//        --redirect https://site/** --redirect http://127.0.0.1:5173/**
//   bun scripts/supabase-admin.ts ai-key <GEMINI_API_KEY> [GEMINI_MODEL]
//   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... \
//     bun scripts/supabase-admin.ts ai-cloudflare [BREEZE_MODEL] [TEMPEST_MODEL]
//   bun scripts/supabase-admin.ts ai-deploy

const token = process.env.SUPABASE_ACCESS_TOKEN

function projectRef(): string {
  const env = readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
  const url = env.match(/^VITE_SUPABASE_URL=(.+)$/m)?.[1]?.trim()
  if (!url) throw new Error('VITE_SUPABASE_URL not found in .env.local')
  return new URL(url).hostname.split('.')[0]
}

async function mgmt(path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await fetch(`https://api.supabase.com${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  })
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text.slice(0, 400)}`)
  }
  return text ? JSON.parse(text) : null
}

async function runSql(ref: string, query: string): Promise<unknown> {
  return mgmt(`/v1/projects/${ref}/database/query`, {
    method: 'POST',
    body: JSON.stringify({ query }),
  })
}

async function setSecrets(ref: string, values: Record<string, string>): Promise<void> {
  const existing = (await mgmt(`/v1/projects/${ref}/secrets`)) as { name: string }[]
  const names = Object.keys(values)
  const stale = names.filter((name) => existing.some((secret) => secret.name === name))
  if (stale.length > 0) {
    await mgmt(`/v1/projects/${ref}/secrets`, {
      method: 'DELETE',
      body: JSON.stringify(stale),
    })
  }
  await mgmt(`/v1/projects/${ref}/secrets`, {
    method: 'POST',
    body: JSON.stringify(names.map((name) => ({ name, value: values[name] }))),
  })
}

async function deployAiChat(ref: string): Promise<'created' | 'updated'> {
  const body = readFileSync(
    new URL('../supabase/functions/ai-chat/index.ts', import.meta.url),
    'utf8',
  )
  const payload = JSON.stringify({
    name: 'AI Assistant',
    body,
    verify_jwt: true,
  })
  try {
    await mgmt(`/v1/projects/${ref}/functions/ai-chat`)
    await mgmt(`/v1/projects/${ref}/functions/ai-chat`, {
      method: 'PATCH',
      body: payload,
    })
    return 'updated'
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('-> 404')) throw error
    await mgmt(`/v1/projects/${ref}/functions`, {
      method: 'POST',
      body: JSON.stringify({
        slug: 'ai-chat',
        verify_jwt: true,
        ...JSON.parse(payload),
      }),
    })
    return 'created'
  }
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2)
  if (
    !command ||
    !['check', 'apply', 'auth-get', 'auth-set', 'ai-key', 'ai-cloudflare', 'ai-deploy'].includes(
      command,
    )
  ) {
    console.error(
      'Usage: bun scripts/supabase-admin.ts <check|apply <file.sql>|auth-get|auth-set --site-url <url> [--redirect <url>]...|ai-key <GEMINI_API_KEY> [GEMINI_MODEL]|ai-cloudflare [BREEZE_MODEL] [TEMPEST_MODEL]|ai-deploy>',
    )
    process.exit(1)
  }
  if (!token) {
    console.error(
      'SUPABASE_ACCESS_TOKEN belum diset. Buat di Supabase Dashboard -> Account Settings -> Access Tokens, lalu export di shell.',
    )
    process.exit(2)
  }

  const ref = projectRef()

  if (command === 'check') {
    const rows = await runSql(
      ref,
      `select
         (to_regclass('private.advisor_subjects') is not null) as junction_exists,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'create_consultation') as consultation_rpc_exists,
         exists (select 1 from information_schema.columns
                 where table_schema = 'private' and table_name = 'profiles'
                   and column_name = 'last_seen_at') as last_seen_exists,
         (select count(*) from private.advisor_subjects) as junction_rows,
         (select count(*) from private.profiles where is_advisor) as advisor_profiles,
         (to_regclass('private.ai_messages') is not null) as ai_messages_table_exists,
         exists (select 1 from information_schema.columns
                 where table_schema = 'private' and table_name = 'ai_messages'
                   and column_name = 'tier') as ai_tier_column_exists,
         (to_regclass('private.ai_conversations') is not null) as ai_conversations_table_exists,
         exists (select 1 from information_schema.columns
                 where table_schema = 'private' and table_name = 'ai_messages'
                   and column_name = 'conversation_id') as ai_conversation_column_exists,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'list_ai_conversations') as ai_sessions_rpc_exists,
         exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname = 'public' and p.proname = 'record_ai_exchange'
                   and p.pronargs = 6) as ai_rpc_v3_exists`,
    )
    console.log(JSON.stringify(rows, null, 2))
    return
  }

  if (command === 'ai-key') {
    const key = args[0]?.trim()
    if (!key) {
      console.error('ai-key needs the Gemini API key: bun run admin:supabase ai-key <GEMINI_API_KEY> [GEMINI_MODEL]')
      process.exit(1)
    }
    const values: Record<string, string> = { GEMINI_API_KEY: key }
    if (args[1]?.trim()) values.GEMINI_MODEL = args[1].trim()
    await setSecrets(ref, values)
    console.log(
      `AI secrets tersimpan di project ${ref}: ${Object.keys(values).join(', ')} (nilai tidak ditampilkan)`,
    )
    return
  }

  if (command === 'ai-cloudflare') {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim()
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim()
    if (!accountId || !apiToken) {
      console.error(
        'ai-cloudflare butuh env CLOUDFLARE_ACCOUNT_ID dan CLOUDFLARE_API_TOKEN. Export dulu di shell yang sama.',
      )
      process.exit(1)
    }
    if (!/^[a-f0-9]{32}$/i.test(accountId)) {
      console.error('CLOUDFLARE_ACCOUNT_ID harus 32 karakter hex.')
      process.exit(1)
    }
    const values: Record<string, string> = {
      CLOUDFLARE_ACCOUNT_ID: accountId,
      CLOUDFLARE_API_TOKEN: apiToken,
    }
    if (args[0]?.trim()) values.CLOUDFLARE_BREEZE_MODEL = args[0].trim()
    if (args[1]?.trim()) values.CLOUDFLARE_TEMPEST_MODEL = args[1].trim()
    await setSecrets(ref, values)
    console.log(
      `AI Cloudflare secrets tersimpan di project ${ref}: ${Object.keys(values).join(', ')} (nilai tidak ditampilkan)`,
    )
    return
  }

  if (command === 'ai-deploy') {
    const result = await deployAiChat(ref)
    console.log(`Edge Function ai-chat ${result === 'created' ? 'dibuat' : 'diperbarui'} di project ${ref}`)
    return
  }

  if (command === 'apply') {
    const file = args[0]
    if (!file) {
      console.error('apply needs a .sql file path')
      process.exit(1)
    }
    const sql = readFileSync(file, 'utf8')
    await runSql(ref, sql)
    console.log(`Applied ${file} to project ${ref}`)
    return
  }

  if (command === 'auth-get') {
    const config = (await mgmt(`/v1/projects/${ref}/auth/config`)) as Record<string, unknown>
    console.log(
      JSON.stringify(
        { site_url: config.site_url, uri_allow_list: config.uri_allow_list },
        null,
        2,
      ),
    )
    return
  }

  // auth-set: merge redirects with the existing allow list.
  const siteUrlIdx = args.indexOf('--site-url')
  const siteUrl = siteUrlIdx >= 0 ? args[siteUrlIdx + 1] : undefined
  const redirects: string[] = []
  args.forEach((arg, i) => {
    if (arg === '--redirect' && args[i + 1]) redirects.push(args[i + 1])
  })
  if (!siteUrl && redirects.length === 0) {
    console.error('auth-set needs --site-url and/or --redirect')
    process.exit(1)
  }

  const current = (await mgmt(`/v1/projects/${ref}/auth/config`)) as Record<string, unknown>
  const existing = String(current.uri_allow_list ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const merged = [...new Set([...existing, ...redirects])]

  const patch: Record<string, unknown> = {}
  if (siteUrl) patch.site_url = siteUrl
  if (redirects.length > 0) patch.uri_allow_list = merged.join(',')

  await mgmt(`/v1/projects/${ref}/auth/config`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  console.log(
    JSON.stringify(
      { site_url: siteUrl ?? current.site_url, uri_allow_list: merged },
      null,
      2,
    ),
  )
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
