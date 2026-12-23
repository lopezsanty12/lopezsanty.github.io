'use client';

import { useEffect } from 'react';
import { ExternalLink, Github, X } from 'lucide-react';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, ProjectData } from '@/lib/types';

interface ProjectModalProps {
  locale: Locale;
  project: ProjectData | null;
  coverUrl: string;
  onClose: () => void;
}

export default function ProjectModal({ locale, project, coverUrl, onClose }: ProjectModalProps) {
  const t = UI_COPY[locale].projects;

  useEffect(() => {
    if (!project) return;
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
        <div className="modal-cover">
          <img
            src={coverUrl || '/assets/project-web-infra.jpg'}
            alt={title}
          />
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

        <div className="modal-content">
          <div>
            <div className="project-meta" style={{ marginBottom: 8 }}>
              <span className="project-cat">{t.filters[project.category]}</span>
              <span>{project.year}</span>
            </div>
            <h3 id="project-modal-title" className="section-title" style={{ fontSize: '1.6rem' }}>
              {title}
            </h3>
            <p className="section-subtitle" style={{ fontSize: '0.96rem', marginTop: 8 }}>
              {summary}
            </p>
          </div>

          <div className="modal-section">
            <h4>{t.modalChallenge}</h4>
            <p>{challenge}</p>
          </div>

          <div className="modal-section">
            <h4>{t.modalArchitecture}</h4>
            <p>{architecture}</p>
          </div>

          <div className="modal-section">
            <h4>{t.modalImpact}</h4>
            <p>{impact}</p>
          </div>

          <div className="modal-section">
            <h4>{t.modalStack}</h4>
            <div className="tag-row">
              {project.tags.map((tag) => (
                <span key={tag} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="modal-actions">
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-sm"
              >
                <Github size={15} />
                {t.modalRepo}
              </a>
            )}
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary btn-sm"
              >
                <ExternalLink size={15} />
                {t.modalLive}
              </a>
            )}
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              {t.modalClose}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
