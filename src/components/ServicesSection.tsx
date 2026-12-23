'use client';

import { Activity, Cloud, Cpu, Database, Layers, ShieldCheck } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, ServiceData } from '@/lib/types';

interface ServicesSectionProps {
  locale: Locale;
  services: ServiceData[];
}

function ServiceIcon({ iconKey }: { iconKey: string }) {
  switch (iconKey) {
    case 'database':
      return <Database size={20} />;
    case 'cpu':
      return <Cpu size={20} />;
    case 'cloud':
      return <Cloud size={20} />;
    case 'activity':
      return <Activity size={20} />;
    case 'shield':
      return <ShieldCheck size={20} />;
    default:
      return <Layers size={20} />;
  }
}

export default function ServicesSection({ locale, services }: ServicesSectionProps) {
  const t = UI_COPY[locale].services;

  return (
    <section id="services" className="section">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 className="section-title">{t.title}</h2>
          <p className="section-subtitle">{t.subtitle}</p>
        </div>

        <div className="services-grid">
          {services.map((service, idx) => {
            const title = pickLocale(locale, service.titleEs, service.titleEn);
            const description = pickLocale(locale, service.descriptionEs, service.descriptionEn);
            const highlights = pickLocale(locale, service.highlightsEs, service.highlightsEn);
            return (
              <article key={service.id ?? service.slug} className="service-card">
                <div className="service-top">
                  <span className="service-icon" aria-hidden="true">
                    <ServiceIcon iconKey={service.iconKey} />
                  </span>
                  <span className="service-index">{String(idx + 1).padStart(2, '0')}</span>
                </div>
                <h3 className="service-title">{title}</h3>
                <p className="service-desc">{description}</p>
                {highlights.length > 0 && (
                  <ul className="service-list" aria-label={t.deliverablesLabel}>
                    {highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
