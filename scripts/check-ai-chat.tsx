import { existsSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { Shell } from '../src/components/Shell'
import { AiChat, AiEmptyState } from '../src/pages/AiChat'
import { AiSidebar } from '../src/components/AiSidebar'
import {
  AiModelPicker,
  FALLBACK_TIERS,
  KAZE_NAMES,
  tierDisplayName,
} from '../src/components/AiModelPicker'

const html = renderToStaticMarkup(<AiChat />)
const empty = renderToStaticMarkup(<AiEmptyState onPick={() => {}} />)
const sidebar = renderToStaticMarkup(
  <AiSidebar
    conversations={[]}
    activeId={null}
    loading={false}
    sending={false}
    displayName="Alya Rahma"
    roleLabel="Siswa"
    theme="light"
    onNewChat={() => {}}
    onSelect={() => {}}
    onRename={async () => {}}
    onDelete={async () => {}}
    onTheme={() => {}}
  />,
)
const shell = renderToStaticMarkup(
  <Shell
    displayName="Alya Rahma"
    isAdvisor={false}
    advisorSubject="History"
    currentNav="ai"
    busy={false}
    error={null}
    onSignOut={() => {}}
  >
    <div />
  </Shell>,
)

const tierNames = FALLBACK_TIERS.map((tier) => tier.id)
const tierLabels = FALLBACK_TIERS.map(tierDisplayName)
const hiddenModelText = /GPT-OSS|Gemini|Cloudflare|Google|gemini-|gpt-oss|@cf\//i
const pickerTempest = renderToStaticMarkup(
  <AiModelPicker
    value="tempest"
    tiers={FALLBACK_TIERS}
    tempestLimit={10}
    tempestRemaining={5}
    onChange={() => {}}
  />,
)
const pickerSource = readFileSync(
  new URL('../src/components/AiModelPicker.tsx', import.meta.url),
  'utf8',
)
const aiStyleSource = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')

const checks: [string, boolean][] = [
  ['AI page has a heading', html.includes('AI Assistant')],
  ['AI page shows a loading status before history arrives', html.includes('Memuat percakapan...')],
  [
    'AI sidebar offers a new chat, search, and a way back to LKPD9',
    sidebar.includes('Percakapan baru') &&
      sidebar.includes('Cari sesi...') &&
      sidebar.includes('Kembali ke LKPD9') &&
      sidebar.includes('Belum ada percakapan. Mulai yang baru.') &&
      sidebar.includes('Alya Rahma'),
  ],
  [
    'AI empty state renders the prompt suggestions',
    empty.includes('Bantu saya mengkritisi research question saya.') &&
      empty.includes('Apa saja isi Bab 1 yang lengkap?') &&
      empty.includes('Bagaimana memilih 4 subject IA yang seimbang?') &&
      empty.includes('Bagaimana menyusun metodologi yang kuat untuk IA saya?') &&
      empty.includes('Pendamping IA LKPD9') &&
      empty.includes('Mau mulai dari mana?'),
  ],
  [
    'AI page defaults to the Auto model picker',
    html.includes('aria-label="Pilih model AI"') &&
      html.includes('ai-model-trigger-label') &&
      html.includes('>Auto<'),
  ],
  [
    'model picker carries the three Kaze models',
    tierNames.join(',') === 'breeze,gale,tempest' &&
      tierLabels.join('|') === 'Kaze Breeze 1.1|Kaze Gale 1.1|Kaze Tempest 1.1' &&
      Object.values(KAZE_NAMES).every((name) => name.startsWith('Kaze ') && name.endsWith(' 1.1')) &&
      FALLBACK_TIERS.every((tier) => tier.available && tier.name === KAZE_NAMES[tier.id]),
  ],
  [
    'model picker uses the transparent Kaze logo and leaks no provider or model names',
    existsSync(new URL('../public/kaze-mark.png', import.meta.url)) &&
      existsSync(new URL('../public/kaze-logo.png', import.meta.url)) &&
      html.includes('src="/kaze-mark.png"') &&
      empty.includes('src="/kaze-logo.png"') &&
      empty.includes('ai-pill-mark') &&
      shell.includes('nav-kaze-icon') &&
      !html.includes('M12 3l1.9 5.1L19 10') &&
      !empty.includes('M12 3l1.9 5.1L19 10') &&
      !shell.includes('M12 3l1.9 5.1L19 10') &&
      !hiddenModelText.test(html) &&
      !hiddenModelText.test(empty) &&
      !hiddenModelText.test(sidebar),
  ],
  ['AI page input is labelled for assistive tech', html.includes('for="ai-input"') && html.includes('id="ai-input"')],
  ['AI page textarea caps input length', html.includes('maxLength="2000"')],
  [
    'AI page send button starts disabled',
    html.includes('class="ai-send"') && html.includes('disabled=""'),
  ],
  [
    'AI page shows the privacy notice and both daily limits',
    html.includes('Jangan kirim data pribadi atau sensitif') &&
      html.includes('Batas 50 pesan per hari, 10 untuk Tempest'),
  ],
  [
    'AI page drops keyboard hints and dotted microcopy',
    !html.includes('Enter untuk kirim') &&
      !html.includes('ai-keyhint') &&
      !html.includes('·') &&
      !html.includes('ai-composer-tabs'),
  ],
  [
    'composer dock fills its background and aligns with the message column',
    /\.ai-dock\s*\{[^}]*background:\s*var\(--surface\)/.test(aiStyleSource) ||
      /\.ai-dock\s*\{[^}]*background:\s*color-mix\(in srgb, var\(--surface\) 84%/.test(
        aiStyleSource,
      ),
  ],
  [
    'composer dock stays outside the empty state and aligns with messages',
    /\.ai-dock \.ai-composer\s*\{\s*max-width:\s*900px;/.test(aiStyleSource) &&
      !html.includes('ai-welcome-composer'),
  ],
  [
    'empty state is an editorial Kaze layout with four accented suggestions',
    empty.includes('data-word="Kaze"') &&
      empty.includes('ai-welcome-top') &&
      empty.includes('ai-suggestion ai-suggestion-1') &&
      empty.includes('ai-suggestion ai-suggestion-4') &&
      /\.ai-welcome \.ai-suggestions\s*\{[^}]*repeat\(4, minmax\(0, 1fr\)\)/.test(
        aiStyleSource,
      ) &&
      aiStyleSource.includes('.ai-welcome::before') &&
      /\.ai-welcome\s*\{[^}]*overflow-y:\s*auto[^}]*scrollbar-width:\s*none/s.test(aiStyleSource),
  ],
  [
    'AI workspace has a full-bleed animated atmosphere that respects reduced motion',
    aiStyleSource.includes('.ai-main::before') &&
      aiStyleSource.includes('@keyframes ai-aurora') &&
      /prefers-reduced-motion: reduce[\s\S]*\.ai-main::before[\s\S]*animation:\s*none\s*!important/.test(
        aiStyleSource,
      ),
  ],
  ['AI page logs messages in a live region', html.includes('role="log"') && html.includes('aria-live="polite"')],
  ['AI page does not render markdown as HTML', !html.includes('dangerouslySetInnerHTML')],
  ['sidebar links to the AI Assistant', shell.includes('href="#/ai"') && shell.includes('data-nav="ai"')],
  ['sidebar marks the AI Assistant as current', shell.includes('aria-current="page"')],
  [
    'model picker marks each tier for quality-based hover effects',
    pickerTempest.includes('ai-model-trigger is-tier-tempest') &&
      pickerSource.includes('is-tier-${selected.id}') &&
      pickerSource.includes('is-tier-${tier.id}'),
  ],
  [
    'tier effects escalate to an animated gold shimmer and respect reduced motion',
    aiStyleSource.includes('.ai-model-option.is-tier-breeze') &&
      aiStyleSource.includes('.ai-model-option.is-tier-gale') &&
      aiStyleSource.includes('.ai-model-option.is-tier-tempest') &&
      aiStyleSource.includes('@keyframes ai-tier-sheen') &&
      aiStyleSource.includes('mask-composite: exclude') &&
      /prefers-reduced-motion: reduce[\s\S]*\.ai-model-option::before\s*\{\s*display: none;/.test(
        aiStyleSource,
      ),
  ],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
}
if (failed) throw new Error(`${failed} AI chat render checks failed`)
console.log('AI chat render checks passed')
