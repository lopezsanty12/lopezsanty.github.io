'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Check, ExternalLink, Github, Share2, X } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import { sanitizeAssetUrl, sanitizeHttpUrl } from '@/lib/security';
import type { Locale, ProjectData } from '@/lib/types';

interface ProjectModalProps {
  locale: Locale;
  project: ProjectData | null;
  coverUrl: string;
  onClose: () => void;
}

export default function ProjectModal({ locale, project, coverUrl, onClose }: ProjectModalProps) {
  const t = UI_COPY[locale].projects;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setCopiedLink(false);
    if (!project) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [project, onClose]);

  if (!project) return null;

  const title = pickLocale(locale, project.titleEs, project.titleEn);
  const summary = pickLocale(locale, project.summaryEs, project.summaryEn);
  const challenge = pickLocale(locale, project.challengeEs, project.challengeEn);
  const architecture = pickLocale(locale, project.architectureEs, project.architectureEn);
  const impact = pickLocale(locale, project.impactEs, project.impactEn);
  const safeCoverUrl = sanitizeAssetUrl(coverUrl) || '/assets/project-web-infra.jpg';
  const safeRepoUrl = sanitizeHttpUrl(project.repoUrl);
  const safeLiveUrl = sanitizeHttpUrl(project.liveUrl);

  const handleCopyCaseLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/projects/${encodeURIComponent(project.slug)}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-panel">
        <div className="modal-topbar">
          <div className="modal-topbar-meta">
            <span className="modal-cat-pill">{t.filters[project.category]}</span>
            <span className="modal-year">{project.year}</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => void handleCopyCaseLink()}
              aria-label={t.copyLink}
            >
              {copiedLink ? <Check size={14} /> : <Share2 size={14} />}
              {copiedLink ? t.linkCopied : t.copyLink}
            </button>
            <button
              type="button"
              className="modal-close"
              id="project-modal-close"
              onClick={onClose}
              aria-label={t.modalClose}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="modal-scroll" ref={scrollRef}>
          <div className="modal-cover">
            <Image src={safeCoverUrl} alt={title} width={1200} height={630} priority />
          </div>

          <div className="modal-body">
            <div className="modal-hero-text">
              <h3 id="project-modal-title" className="modal-title">
                {title}
              </h3>
              <p className="modal-summary">{summary}</p>
            </div>

            <div className="modal-cards">
              <section className="modal-detail-card">
                <div className="modal-detail-head">
                  <span className="modal-detail-num">01</span>
                  <h4>{t.modalChallenge}</h4>
                </div>
                <p>{challenge}</p>
              </section>

              <section className="modal-detail-card modal-detail-card-accent">
                <div className="modal-detail-head">
                  <span className="modal-detail-num">02</span>
                  <h4>{t.modalArchitecture}</h4>
                </div>
                <p>{architecture}</p>
              </section>

              <section className="modal-detail-card modal-detail-card-impact">
                <div className="modal-detail-head">
                  <span className="modal-detail-num">03</span>
                  <h4>{t.modalImpact}</h4>
                </div>
                <p>{impact}</p>
              </section>
            </div>

            <div className="modal-stack-block">
              <h4>{t.modalStack}</h4>
              <div className="tag-row">
                {project.tags.map((tag) => (
                  <span key={tag} className="tag">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <div className="modal-actions-links">
            <Link
              href={`/projects/${encodeURIComponent(project.slug)}`}
              className="btn btn-secondary btn-sm"
            >
              {t.openPage}
              <ArrowUpRight size={14} />
            </Link>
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
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            {t.modalClose}
          </button>
        </div>
      </div>
    </div>
  );
}
