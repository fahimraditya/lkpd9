import { useEffect, useState } from 'react'
import { getAppEra } from '../lib/api'
import type { AppEraInfo } from '../lib/types'
import { useLang, type StrKey } from '../lib/lang'

const ERA_KEYS: Record<string, StrKey> = {
  drafting: 'era.drafting',
  supervisor: 'era.supervisor',
  golden: 'era.golden',
}

export function EraBanner() {
  const { t } = useLang()
  const [era, setEra] = useState<AppEraInfo | null>(null)

  useEffect(() => {
    let active = true
    getAppEra()
      .then((data) => {
        if (active) setEra(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  if (!era) return null

  let note: string
  if (!era.era_ends_at) {
    note = t('era.noDeadline')
  } else {
    const end = new Date(`${era.era_ends_at}T00:00:00`)
    const days = Math.ceil((end.getTime() - Date.now()) / 86_400_000)
    note =
      days < 0
        ? t('era.overdue')
        : days === 0
          ? t('era.endsToday')
          : t('era.endsIn', { n: days })
  }

  return (
    <section className="card era-banner" aria-label={t(ERA_KEYS[era.era] ?? 'era.drafting')}>
      <div className="entity-main">
        <h2>{t(ERA_KEYS[era.era] ?? 'era.drafting')}</h2>
        <p className="hint">{note}</p>
      </div>
      <span className="subject-chip">{t('era.goldenSoon')}</span>
    </section>
  )
}
