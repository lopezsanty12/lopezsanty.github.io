'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Github, Share2 } from 'lucide-react';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { isS3StoragePath, resolveAssetUrl } from '@/lib/backend-client';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import { sanitizeAssetUrl, sanitizeHttpUrl } from '@/lib/security';
import type { Locale, ProjectData, SiteProfileData, Theme } from '@/lib/types';
import Footer from './Footer';
import Navbar from './Navbar';

const LOCALES = ['es', 'en'] as const;
const THEMES = ['dark', 'light'] as const;

interface ProjectCaseViewProps {
  project: ProjectData;
  otherProjects: ProjectData[];
  profile: SiteProfileData;
  isAmplifyLive: boolean;
}

export default function ProjectCaseView({
  project,
  otherProjects,
  profile,
  isAmplifyLive,
}: ProjectCaseViewProps) {
  const [locale, setLocaleState, localeHydrated] = useLocalStorage<Locale>(
    'portfolio-locale',
    'es',
    LOCALES
  );
  const [theme, setThemeState, themeHydrated] = useLocalStorage<Theme>(
    'portfolio-theme',
    'dark',
    THEMES
  );
  const [coverUrl, setCoverUrl] = useState<string>(
    sanitizeAssetUrl(project.coverImagePath) || '/assets/project-web-infra.jpg'
  );
  const [otherCovers, setOtherCovers] = useState<Record<string, string>>({});
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!localeHydrated) return;
    document.documentElement.setAttribute('lang', locale);
  }, [locale, localeHydrated]);

  useEffect(() => {
    if (!themeHydrated) return;
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme, themeHydrated]);

  useEffect(() => {
    let active = true;

    async function loadCovers() {
      if (isS3StoragePath(project.coverImagePath)) {
        const resolved = await resolveAssetUrl(project.coverImagePath);
        if (active && resolved) setCoverUrl(sanitizeAssetUrl(resolved) || coverUrl);
      }

      const entries = await Promise.all(
        otherProjects.map(async (item) => {
          if (!isS3StoragePath(item.coverImagePath)) {
            return [
              item.slug,
              sanitizeAssetUrl(item.coverImagePath) || '/assets/project-web-infra.jpg',
            ] as const;
          }
          const url = await resolveAssetUrl(item.coverImagePath);
          return [item.slug, sanitizeAssetUrl(url) || '/assets/project-web-infra.jpg'] as const;
        })
      );

      if (active) {
        const map: Record<string, string> = {};
        for (const [k, v] of entries) {
          map[k] = v;
        }
        setOtherCovers(map);
      }
    }

    void loadCovers();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.coverImagePath, otherProjects]);

  const t = UI_COPY[locale].projects;
  const title = pickLocale(locale, project.titleEs, project.titleEn);
  const summary = pickLocale(locale, project.summaryEs, project.summaryEn);
  const challenge = pickLocale(locale, project.challengeEs, project.challengeEn);
  const architecture = pickLocale(locale, project.architectureEs, project.architectureEn);
  const impact = pickLocale(locale, project.impactEs, project.impactEn);
  const safeRepoUrl = sanitizeHttpUrl(project.repoUrl);
  const safeLiveUrl = sanitizeHttpUrl(project.liveUrl);

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = window.location.href;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <>
      <a href="#case-content" className="skip-link">
        {locale === 'es' ? 'Saltar al contenido principal' : 'Skip to main content'}
      </a>

      <Navbar
        locale={locale}
        theme={theme}
        isAmplifyLive={isAmplifyLive}
        onLocaleChange={setLocaleState}
        onThemeToggle={() => setThemeState(theme === 'dark' ? 'light' : 'dark')}
      />

      <main id="case-content" className="case-page">
        <div className="container">
          <div className="case-breadcrumb-row">
            <Link href="/#projects" className="text-link-btn">
              <ArrowLeft size={16} />
              {t.backToProjects}
            </Link>
            <button
              type="button"
              id="case-copy-link-btn"
              className="btn btn-secondary btn-sm"
              onClick={() => void handleCopyShareLink()}
            >
              {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
              {copiedLink ? t.linkCopied : t.copyLink}
            </button>
          </div>

          <header className="case-hero">
            <div className="case-meta-row">
              <span className="modal-cat-pill">{t.filters[project.category]}</span>
              <span className="modal-year">
                {project.featured ? `${t.featured} · ` : ''}
                {project.year}
              </span>
            </div>
            <h1 className="case-title">{title}</h1>
            <p className="case-summary">{summary}</p>
            <div className="case-actions">
              {safeRepoUrl && (
                <a
                  href={safeRepoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  <Github size={15} />
                  {t.modalRepo}
                </a>
              )}
              {safeLiveUrl && (
                <a
                  href={safeLiveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <ExternalLink size={15} />
                  {t.modalLive}
                </a>
              )}
              {!safeRepoUrl && !safeLiveUrl && (
                <span className="modal-private-note">{t.modalPrivateNote}</span>
              )}
            </div>
          </header>

          <div className="case-cover-frame">
            <Image src={coverUrl} alt={title} width={1200} height={630} priority />
          </div>

          <div className="case-content-grid">
            <section className="modal-detail-card">
              <div className="modal-detail-head">
                <span className="modal-detail-num">01</span>
                <h2>{t.modalChallenge}</h2>
              </div>
              <p>{challenge}</p>
            </section>

            <section className="modal-detail-card modal-detail-card-accent">
              <div className="modal-detail-head">
                <span className="modal-detail-num">02</span>
                <h2>{t.modalArchitecture}</h2>
              </div>
              <p>{architecture}</p>
            </section>

            <section className="modal-detail-card modal-detail-card-impact">
              <div className="modal-detail-head">
                <span className="modal-detail-num">03</span>
                <h2>{t.modalImpact}</h2>
              </div>
              <p>{impact}</p>
            </section>

            <section className="case-stack-card">
              <h2 className="admin-section-title">{t.modalStack}</h2>
              <div className="tag-row">
                {project.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
            </section>
          </div>

          <section className="case-cta-banner">
            <div>
              <h2>
                {locale === 'es'
                  ? '¿Necesitas una arquitectura similar?'
                  : 'Need a similar architecture?'}
              </h2>
              <p>
                {locale === 'es'
                  ? 'Conversemos sobre diseño cloud, pipelines de datos o automatización para tu equipo.'
                  : "Let's discuss cloud architecture, data pipelines, or automation for your team."}
              </p>
            </div>
            <Link href="/#contact" className="btn btn-primary">
              {UI_COPY[locale].hero.contactMe}
              <ArrowRight size={16} />
            </Link>
          </section>

          {otherProjects.length > 0 && (
            <section className="case-related">
              <h2 className="case-related-title">{t.otherCases}</h2>
              <div className="projects-grid-3">
                {otherProjects.map((item) => {
                  const itemTitle = pickLocale(locale, item.titleEs, item.titleEn);
                  const itemSummary = pickLocale(locale, item.summaryEs, item.summaryEn);
                  const itemCover =
                    otherCovers[item.slug] ||
                    sanitizeAssetUrl(item.coverImagePath) ||
                    '/assets/project-web-infra.jpg';

                  return (
                    <article key={item.slug} className="project-card">
                      <div className="project-media">
                        <Image
                          src={itemCover}
                          alt={itemTitle}
                          width={800}
                          height={450}
                          loading="lazy"
                        />
                      </div>
                      <div className="project-body">
                        <div className="project-meta">
                          <span className="project-cat">{t.filters[item.category]}</span>
                          <span>{item.year}</span>
                        </div>
                        <h3 className="project-title">{itemTitle}</h3>
                        <p className="project-summary">{itemSummary}</p>
                        <div className="project-footer">
                          <Link href={`/projects/${item.slug}`} className="text-link-btn">
                            {t.viewCase}
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer locale={locale} profile={profile} />
    </>
  );
}
