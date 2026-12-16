import { SUBJECT_ACCENTS, SUBJECT_GROUPS } from '../lib/subjects'
import { useLang } from '../lib/lang'

interface Props {
  value: string[]
  onChange: (value: string[]) => void
}

// Pick exactly 4 subjects with at least one from each of Groups 3, 4 and 5.
export function SubjectPicker({ value, onChange }: Props) {
  const { t } = useLang()
  const missingGroup = SUBJECT_GROUPS.find(
    (group) => !value.some((name) => group.subjects.includes(name)),
  )
  const issueText =
    value.length !== 4
      ? t('picker.pickFour', { n: value.length })
      : missingGroup
        ? t('picker.missingGroup', { group: missingGroup.label })
        : t('picker.complete')

  function toggle(name: string) {
    onChange(
      value.includes(name)
        ? value.filter((item) => item !== name)
        : [...value, name],
    )
  }

  return (
    <div className="subject-picker">
      {SUBJECT_GROUPS.map((group) => (
        <fieldset key={group.group} className="subject-group">
          <legend>
            {group.label} <span className="hint">{t('picker.required')}</span>
          </legend>
          <div className="subject-options">
            {group.subjects.map((name) => {
              const checked = value.includes(name)
              return (
                <label
                  key={name}
                  className="subject-option"
                  style={
                    {
                      '--subject-accent': SUBJECT_ACCENTS[name],
                    } as React.CSSProperties
                  }
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={!checked && value.length >= 4}
                    onChange={() => toggle(name)}
                  />
                  <span className="subject-dot" aria-hidden="true" />
                  <span>{name}</span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      <p className="hint" role="status" aria-live="polite">
        {t('picker.count', { n: value.length })} · {issueText}
      </p>
    </div>
  )
}
