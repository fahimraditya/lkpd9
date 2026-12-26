import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang, type StrKey } from '../lib/lang'
import type { AiTierConfig, AiTierId } from '../lib/types'
import { CheckIcon, ChevronDownIcon, SearchIcon } from './icons'

export type AiModelChoice = AiTierId | 'auto'

export const AI_MODEL_STORAGE_KEY = 'lkpd9-ai-model'

export const KAZE_NAMES: Record<AiTierId, string> = {
  breeze: 'Kaze Breeze 1.1',
  gale: 'Kaze Gale 1.1',
  tempest: 'Kaze Tempest 1.1',
}

export const FALLBACK_TIERS: AiTierConfig[] = [
  { id: 'breeze', name: KAZE_NAMES.breeze, available: true },
  { id: 'gale', name: KAZE_NAMES.gale, available: true },
  { id: 'tempest', name: KAZE_NAMES.tempest, available: true },
]

const TIER_DESC: Record<AiTierId, StrKey> = {
  breeze: 'ai.tierDesc.breeze',
  gale: 'ai.tierDesc.gale',
  tempest: 'ai.tierDesc.tempest',
}

const TIER_NOTE: Record<AiTierId, StrKey> = {
  breeze: 'ai.tierNote.breeze',
  gale: 'ai.tierNote.gale',
  tempest: 'ai.tierNote.tempest',
}

export function tierDisplayName(tier: Pick<AiTierConfig, 'id'>): string {
  return KAZE_NAMES[tier.id] ?? tier.id
}

export function resolveAiTier(
  tiers: AiTierConfig[],
  choice: AiModelChoice,
  defaultTier: AiTierId | null,
): AiTierConfig | null {
  if (choice !== 'auto') {
    const chosen = tiers.find((tier) => tier.id === choice && tier.available)
    if (chosen) return chosen
  }
  if (defaultTier) {
    const preferred = tiers.find((tier) => tier.id === defaultTier && tier.available)
    if (preferred) return preferred
  }
  return tiers.find((tier) => tier.available) ?? null
}

interface Props {
  value: AiModelChoice
  tiers: AiTierConfig[]
  tempestLimit?: number
  tempestRemaining?: number | null
  disabled?: boolean
  openUp?: boolean
  onChange: (value: AiModelChoice) => void
}

export function AiModelPicker({
  value,
  tiers,
  tempestLimit = 10,
  tempestRemaining = null,
  disabled = false,
  openUp = false,
  onChange,
}: Props) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    searchRef.current?.focus()
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const selected = tiers.find((tier) => tier.id === value)
  const selectedLabel =
    value === 'auto' || !selected ? t('ai.modelAuto') : tierDisplayName(selected)
  const selectedTierClass = value !== 'auto' && selected ? ` is-tier-${selected.id}` : ''

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!needle) return tiers
    return tiers.filter((tier) =>
      [tierDisplayName(tier), t(TIER_DESC[tier.id]), t(TIER_NOTE[tier.id])]
        .join(' ')
        .toLowerCase()
        .includes(needle),
    )
  }, [needle, tiers, t])

  const autoMatches =
    !needle ||
    [t('ai.modelAuto'), t('ai.modelAutoBadge'), t('ai.modelAutoDesc')]
      .join(' ')
      .toLowerCase()
      .includes(needle)

  function closeAndFocus() {
    setOpen(false)
    setQuery('')
    triggerRef.current?.focus()
  }

  function choose(next: AiModelChoice) {
    onChange(next)
    closeAndFocus()
  }

  return (
    <div
      className={`ai-model-picker${openUp ? ' is-up' : ''}${open ? ' is-open' : ''}`}
      ref={wrapperRef}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation()
          closeAndFocus()
        }
      }}
    >
      <button
        type="button"
        className={`ai-model-trigger${selectedTierClass}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t('ai.modelLabel')}
        disabled={disabled}
        ref={triggerRef}
        onClick={() => setOpen((current) => !current)}
      >
        <img src="/kaze-mark.png" alt="" className="ai-kaze-mark" aria-hidden="true" />
        <span className="ai-model-trigger-label">{selectedLabel}</span>
        <ChevronDownIcon size={14} />
      </button>

      {open ? (
        <div className="ai-model-menu">
          <label className="ai-model-search">
            <SearchIcon size={15} />
            <span className="sr-only">{t('ai.modelSearch')}</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              placeholder={t('ai.modelSearch')}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <div className="ai-model-list" role="listbox" aria-label={t('ai.modelLabel')}>
            {autoMatches ? (
              <button
                type="button"
                role="option"
                aria-selected={value === 'auto'}
                className="ai-model-option"
                onClick={() => choose('auto')}
              >
                <span className="ai-model-glyph" aria-hidden="true">
                  <img src="/kaze-mark.png" alt="" className="ai-kaze-mark" />
                </span>
                <span className="ai-model-copy">
                  <span className="ai-model-name">
                    {t('ai.modelAuto')}
                    <span className="ai-tag">{t('ai.modelAutoBadge')}</span>
                  </span>
                  <span className="ai-model-desc">{t('ai.modelAutoDesc')}</span>
                </span>
                {value === 'auto' ? (
                  <span className="ai-model-check" aria-hidden="true">
                    <CheckIcon size={16} />
                  </span>
                ) : null}
              </button>
            ) : null}

            {filtered.map((tier) => {
              const active = value === tier.id
              const tempestOut = tier.id === 'tempest' && tempestRemaining === 0
              const blocked = !tier.available || tempestOut
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`ai-model-option is-tier-${tier.id}${blocked ? ' is-disabled' : ''}`}
                  disabled={blocked}
                  onClick={() => choose(tier.id)}
                >
                  <span className="ai-model-glyph" aria-hidden="true">
                    <img src="/kaze-mark.png" alt="" className="ai-kaze-mark" />
                  </span>
                  <span className="ai-model-copy">
                    <span className="ai-model-name">
                      {tierDisplayName(tier)}
                      <span className="ai-tag">{t('ai.modelFree')}</span>
                      {blocked ? (
                        <span className="ai-tag is-off">
                          {tempestOut ? t('ai.tierQuotaOut') : t('ai.tierUnavailable')}
                        </span>
                      ) : null}
                    </span>
                    <span className="ai-model-sub">{t(TIER_DESC[tier.id])}</span>
                    <span className="ai-model-desc">{t(TIER_NOTE[tier.id])}</span>
                    {tier.id === 'tempest' && typeof tempestRemaining === 'number' ? (
                      <span
                        className={`ai-model-quota${tempestRemaining === 0 ? ' is-empty' : ''}`}
                      >
                        {tempestRemaining === 0
                          ? t('ai.quotaReached')
                          : t('ai.modelQuota', {
                              remaining: tempestRemaining,
                              limit: tempestLimit,
                            })}
                      </span>
                    ) : null}
                  </span>
                  {active ? (
                    <span className="ai-model-check" aria-hidden="true">
                      <CheckIcon size={16} />
                    </span>
                  ) : null}
                </button>
              )
            })}

            {!autoMatches && filtered.length === 0 ? (
              <p className="ai-model-empty">{t('ai.modelNoResults')}</p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}
