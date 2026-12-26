'use client';

import { Briefcase, GraduationCap } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { EducationData, ExperienceData, Locale } from '@/lib/types';

interface ExperienceSectionProps {
  locale: Locale;
  experiences: ExperienceData[];
  education: EducationData[];
}

export default function ExperienceSection({
  locale,
  experiences,
  education,
}: ExperienceSectionProps) {
  const t = UI_COPY[locale].experience;

  return (
    <section id="experience" className="section">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 className="section-title">{t.title}</h2>
        </div>

        <div className="trajectory-grid">
          <div>
            <h3 className="column-heading">
              <Briefcase size={18} style={{ color: 'var(--accent)' }} />
              {t.workTitle}
            </h3>
            <div className="timeline">
              {experiences.map((exp, idx) => {
                const role = pickLocale(locale, exp.roleEs, exp.roleEn);
                const period = pickLocale(locale, exp.periodEs, exp.periodEn);
                const bullets = pickLocale(locale, exp.bulletsEs, exp.bulletsEn);

                return (
                  <article
                    key={exp.id ?? `${exp.organization}-${idx}`}
                    className={`timeline-item ${exp.current ? 'current' : ''}`}
                  >
                    <span className="timeline-dot" aria-hidden="true" />
                    <div className="timeline-header">
                      <h4 className="timeline-role">{role}</h4>
                      <span className="timeline-period">{period}</span>
                    </div>
                    <div className="timeline-org">
                      {exp.organization} · {exp.location}
                    </div>
                    <ul className="timeline-bullets">
                      {bullets.map((bullet) => (
                        <li key={bullet}>{bullet}</li>
                      ))}
                    </ul>
                  </article>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="column-heading">
              <GraduationCap size={19} style={{ color: 'var(--accent)' }} />
              {t.educationTitle}
            </h3>
            <div className="edu-ledger">
              {education.map((edu, idx) => {
                const degree = pickLocale(locale, edu.degreeEs, edu.degreeEn);
                const year = pickLocale(locale, edu.yearEs, edu.yearEn);
                const distinction = pickLocale(locale, edu.distinctionEs, edu.distinctionEn);

                return (
                  <article key={edu.id ?? `${edu.degreeEn}-${idx}`} className="edu-row">
                    <div className="edu-year">{year}</div>
                    <h4 className="edu-degree">{degree}</h4>
                    <p className="edu-inst">{edu.institution}</p>
                    {distinction && <span className="edu-distinction">{distinction}</span>}
                  </article>
                );
              })}
            </div>

            <div className="languages-strip">
              <h4>{t.languagesTitle}</h4>
              <div className="lang-row">
                <strong>{t.spanishLabel}</strong>
                <span>{t.spanishLevel}</span>
              </div>
              <div className="lang-row">
                <strong>{t.englishLabel}</strong>
                <span>{t.englishLevel}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
