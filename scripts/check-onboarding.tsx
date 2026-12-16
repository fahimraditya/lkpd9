import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { OnboardingScreen } from '../src/components/OnboardingScreen'
import { validateDisplayName } from '../src/lib/validation'

const html = renderToStaticMarkup(
  <OnboardingScreen
    suggestedName="Alya Rahma"
    busy={false}
    error={null}
    onSubmit={() => {}}
  />,
)

const source = readFileSync(
  new URL('../src/components/OnboardingScreen.tsx', import.meta.url),
  'utf8',
)
const onChangeLine = source.split('\n').find((line) => line.includes('onChange'))

const checks: [string, boolean][] = [
  ['renders the suggested two-word name', html.includes('value="Alya Rahma"')],
  [
    'typing handler keeps the raw value (no trim while typing)',
    !!onChangeLine && !onChangeLine.includes('normalizeName'),
  ],
  [
    'submit validation accepts a two-word name typed with spaces',
    validateDisplayName('  Alya   Rahma ').ok,
  ],
  [
    'submit validation still rejects a single word',
    !validateDisplayName('Alya ').ok,
  ],
]

let failed = 0
for (const [label, ok] of checks) {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`)
}
if (failed) throw new Error(`${failed} onboarding checks failed`)
console.log('onboarding checks passed')
