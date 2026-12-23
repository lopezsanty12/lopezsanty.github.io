'use client';

import { ArrowUpRight, Download, Github, Linkedin, Mail } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, SiteProfileData } from '@/lib/types';

interface HeroSectionProps {
  locale: Locale;
  profile: SiteProfileData;
  resolvedAvatarUrl: string;
  resolvedCvUrl: string;
  onRequestCv: () => void;
}

export default function HeroSection({
  locale,
  profile,
  resolvedAvatarUrl,
  resolvedCvUrl,
  onRequestCv,
}: HeroSectionProps) {
  const t = UI_COPY[locale].hero;
  const headline = pickLocale(locale, profile.headlineEs, profile.headlineEn);
  const subheadline = pickLocale(locale, profile.subheadlineEs, profile.subheadlineEn);
  const currentRole = pickLocale(locale, profile.currentRoleEs, profile.currentRoleEn);
  const location = pickLocale(locale, profile.locationEs, profile.locationEn);
  const availability = pickLocale(locale, profile.availabilityEs, profile.availabilityEn);

  return (
    <section id="top" className="section-hero">
      <div className="container hero-grid">
        <div>
          <p className="hero-eyebrow">{t.eyebrow}</p>
          <h1 className="hero-title">{profile.fullName}</h1>
          <p className="hero-role">{headline}</p>
          <p className="hero-desc">{subheadline}</p>

          <div className="hero-cta-row">
            <a href="#projects" className="btn btn-primary" id="hero-projects-cta">
              {t.viewProjects}
              <ArrowUpRight size={17} />
            </a>

            {resolvedCvUrl ? (
              <a
                href={resolvedCvUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary"
                id="hero-cv-download-btn"
              >
                <Download size={16} />
                {t.downloadCv}
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                id="hero-cv-request-btn"
                onClick={onRequestCv}
              >
                <Download size={16} />
                {t.requestCv}
              </button>
            )}

            <a href="#contact" className="btn btn-ghost" id="hero-contact-cta">
              {t.contactMe}
            </a>
          </div>

          <div className="hero-pillars">
            {t.pillars.map((pillar) => (
              <div key={pillar.label}>
                <div className="pillar-label">{pillar.label}</div>
                <div className="pillar-detail">{pillar.detail}</div>
              </div>
            ))}
          </div>
        </div>

        <aside className="profile-card" aria-label={locale === 'es' ? 'Ficha profesional' : 'Professional profile'}>
          <div className="profile-top">
            <img
              src={resolvedAvatarUrl || '/assets/profile.png'}
              alt={profile.fullName}
              className="profile-avatar"
              width={78}
              height={78}
            />
            <div>
              <div className="profile-name">Santiago López</div>
              <div className="profile-loc">{location}</div>
              <div className="profile-status">
                <span className="status-dot" aria-hidden="true" />
                <span>{locale === 'es' ? 'Consultoría abierta' : 'Open to consulting'}</span>
              </div>
            </div>
          </div>

          <div className="spec-list">
            <div className="spec-row">
              <span className="spec-key">{t.metaRole}</span>
              <span className="spec-val">{currentRole}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">{t.metaFocus}</span>
              <span className="spec-val mono">{t.metaFocusVal}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">{t.metaCredentials}</span>
              <span className="spec-val">{t.metaCredentialsVal}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">{t.metaEnvs}</span>
              <span className="spec-val mono">{t.metaEnvsVal}</span>
            </div>
            <div className="spec-row">
              <span className="spec-key">{t.metaPlatform}</span>
              <span className="spec-val mono">{t.metaPlatformVal}</span>
            </div>
          </div>

          <p className="privacy-note" style={{ marginBottom: 14 }}>
            {availability}
          </p>

          <div className="profile-socials">
            <a
              href={profile.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="social-link"
              aria-label="GitHub"
            >
              <Github size={15} />
              GitHub
            </a>
            <a
              href={profile.linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="social-link"
              aria-label="LinkedIn"
            >
              <Linkedin size={15} />
              LinkedIn
            </a>
            <a href={`mailto:${profile.email}`} className="social-link" aria-label="Email">
              <Mail size={15} />
              Email
            </a>
          </div>
        </aside>
      </div>
    </section>
  );
}
