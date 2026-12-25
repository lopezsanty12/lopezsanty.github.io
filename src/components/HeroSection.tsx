'use client';

import Image from 'next/image';
import { ArrowUpRight, Download, Github, Linkedin, Mail, MapPin } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, SiteProfileData } from '@/lib/types';

interface HeroSectionProps {
  locale: Locale;
  profile: SiteProfileData;
  resolvedAvatarUrl: string;
  resolvedCvUrl: string;
}

export default function HeroSection({
  locale,
  profile,
  resolvedAvatarUrl,
  resolvedCvUrl,
}: HeroSectionProps) {
  const t = UI_COPY[locale].hero;
  const headline = pickLocale(locale, profile.headlineEs, profile.headlineEn);
  const subheadline = pickLocale(locale, profile.subheadlineEs, profile.subheadlineEn);
  const location = pickLocale(locale, profile.locationEs, profile.locationEn);
  const currentRole = pickLocale(locale, profile.currentRoleEs, profile.currentRoleEn);

  // Credibility strip — values derived from live profile data, labels from i18n.
  const metrics = [
    { value: currentRole, label: t.metricLabels[0] },
    { value: 'AWS · GCP · Azure', label: t.metricLabels[1] },
    { value: 'Python · Kafka · IA', label: t.metricLabels[2] },
    { value: 'M.Sc. Cum Laude', label: t.metricLabels[3] },
  ];

  return (
    <section id="top" className="section-hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">{headline}</p>
            <h1 className="hero-title">{profile.fullName}</h1>
            <p className="hero-desc">{subheadline}</p>

            <div className="hero-cta-row">
              <a href="#projects" className="btn btn-primary" id="hero-projects-cta">
                {t.viewProjects}
                <ArrowUpRight size={17} />
              </a>

              <a href="#contact" className="btn btn-secondary" id="hero-contact-cta">
                {t.contactMe}
              </a>

              {resolvedCvUrl && (
                <a
                  href={resolvedCvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost"
                  id="hero-cv-download-btn"
                >
                  <Download size={16} />
                  {t.downloadCv}
                </a>
              )}
            </div>

            <div className="hero-inline-links">
              <span className="hero-inline-sep">
                <MapPin size={15} />
                {location}
              </span>
              <a href={`mailto:${profile.email}`}>
                <Mail size={15} />
                {profile.email}
              </a>
              <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <Github size={16} />
                GitHub
              </a>
              <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <Linkedin size={16} />
                LinkedIn
              </a>
            </div>
          </div>

          <div className="portrait-stage">
            <div className="portrait-halo">
              <Image
                src={resolvedAvatarUrl || '/assets/profile.png'}
                alt={profile.fullName}
                className="portrait-img"
                width={268}
                height={268}
                priority
              />
            </div>
            <div className="portrait-caption">
              <strong>{currentRole}</strong>
              <span>{t.captionCred}</span>
            </div>
          </div>
        </div>

        <div className="credibility-strip">
          {metrics.map((metric) => (
            <div key={metric.label} className="metric-cell">
              <div className="metric-value">{metric.value}</div>
              <div className="metric-label">{metric.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
