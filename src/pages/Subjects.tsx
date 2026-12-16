import { SUBJECT_ACCENTS, SUBJECT_BACKGROUNDS, SUBJECT_GROUPS } from '../lib/subjects'
import { LayersIcon, SUBJECT_ICONS } from '../components/icons'
import { useLang } from '../lib/lang'

export function Subjects() {
  const { t } = useLang()
  return (
    <>
      <header className="page-head">
        <h1>{t('subjects.title')}</h1>
        <p className="page-sub">{t('subjects.sub')}</p>
      </header>
      {SUBJECT_GROUPS.map((group) => (
        <section className="card" key={group.group} style={{ marginBottom: 16 }}>
          <div className="card-head">
            <h2>{group.label}</h2>
          </div>
          <div className="subject-grid">
            {group.subjects.map((subject) => {
              const Icon = SUBJECT_ICONS[subject] ?? LayersIcon
              return (
                <a
                  key={subject}
                  className="subject-tile"
                  data-group={group.group}
                  href={`#/subjects/${encodeURIComponent(subject)}`}
                  style={
                    {
                      '--subject-accent': SUBJECT_ACCENTS[subject],
                      ...(SUBJECT_BACKGROUNDS[subject]
                        ? {
                            '--subject-bg': `url("${SUBJECT_BACKGROUNDS[subject].image}")`,
                            '--subject-pos': SUBJECT_BACKGROUNDS[subject].pos,
                          }
                        : {}),
                    } as React.CSSProperties
                  }
                >
                  <span className="subject-tile-icon">
                    <Icon size={22} />
                  </span>
                  <span className="subject-tile-name">{subject}</span>
                  <span className="subject-tile-sub">{t('subjects.tileSub')}</span>
                <span className="tile-cta">{t('subjects.open')}</span>
                </a>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
