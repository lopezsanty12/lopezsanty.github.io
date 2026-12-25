'use client';

import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, SkillCategoryData } from '@/lib/types';

interface StackSectionProps {
  locale: Locale;
  skillCategories: SkillCategoryData[];
}

export default function StackSection({ locale, skillCategories }: StackSectionProps) {
  const t = UI_COPY[locale].stack;

  return (
    <section id="stack" className="section">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 className="section-title">{t.title}</h2>
          <p className="section-subtitle">{t.subtitle}</p>
        </div>

        <div className="stack-matrix">
          {skillCategories.map((category, idx) => (
            <div key={category.id ?? `${category.nameEn}-${idx}`} className="stack-row">
              <h3>{pickLocale(locale, category.nameEs, category.nameEn)}</h3>
              <div className="stack-tags">
                {category.skills.map((skill) => (
                  <span key={skill} className="tag">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
