'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowRight, Github } from 'lucide-react';
import { isS3StoragePath } from '@/lib/backend-client';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import { sanitizeAssetUrl, sanitizeHttpUrl } from '@/lib/security';
import type { Locale, ProjectCategory, ProjectData } from '@/lib/types';

interface ProjectsSectionProps {
  locale: Locale;
  projects: ProjectData[];
  resolvedCoverUrls: Record<string, string>;
  onSelectProject: (project: ProjectData) => void;
}

const FILTER_KEYS: Array<'ALL' | ProjectCategory> = ['ALL', 'DATA_AI', 'CLOUD_DEVOPS', 'FULLSTACK'];

export default function ProjectsSection({
  locale,
  projects,
  resolvedCoverUrls,
  onSelectProject,
}: ProjectsSectionProps) {
  const [filter, setFilter] = useState<'ALL' | ProjectCategory>('ALL');
  const t = UI_COPY[locale].projects;

  const visibleProjects =
    filter === 'ALL' ? projects : projects.filter((project) => project.category === filter);

  const renderCard = (project: ProjectData, flagship = false) => {
    const title = pickLocale(locale, project.titleEs, project.titleEn);
    const summary = pickLocale(locale, project.summaryEs, project.summaryEn);
    const coverKey = project.id ?? project.slug;
    const isS3Cover = isS3StoragePath(project.coverImagePath);
    const coverUrl =
      sanitizeAssetUrl(resolvedCoverUrls[coverKey]) ||
      (!isS3Cover
        ? sanitizeAssetUrl(project.coverImagePath) || '/assets/project-web-infra.jpg'
        : '');
    const safeRepoUrl = sanitizeHttpUrl(project.repoUrl);

    return (
      <article key={coverKey} className={`project-card ${flagship ? 'project-card-flagship' : ''}`}>
        <div className="project-media">
          {coverUrl && <Image src={coverUrl} alt={title} width={800} height={450} loading="lazy" />}
        </div>
        <div className="project-body">
          <div className="project-meta">
            <span className="project-cat">{t.filters[project.category]}</span>
            <span>
              {project.featured ? `${t.featured} · ` : ''}
              {project.year}
            </span>
          </div>
          <h3 className="project-title">{title}</h3>
          <p className="project-summary">{summary}</p>
          <div className="tag-row">
            {project.tags.slice(0, flagship ? 6 : 4).map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))}
          </div>
          <div className="project-footer">
            <button
              type="button"
              className="text-link-btn"
              id={`open-project-${project.slug}`}
              onClick={() => onSelectProject(project)}
            >
              {t.viewCase}
              <ArrowRight size={15} />
            </button>
            {safeRepoUrl && (
              <a
                href={safeRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                aria-label={`${t.modalRepo}: ${title}`}
              >
                <Github size={14} />
                GitHub
              </a>
            )}
          </div>
        </div>
      </article>
    );
  };

  const showFlagshipLayout = filter === 'ALL' && visibleProjects.length >= 4;

  return (
    <section id="projects" className="section">
      <div className="container">
        <div className="projects-head">
          <div className="section-header">
            <p className="eyebrow">{t.eyebrow}</p>
            <h2 className="section-title">{t.title}</h2>
            <p className="section-subtitle">{t.subtitle}</p>
          </div>

          <div className="filter-bar" role="tablist" aria-label={t.title}>
            {FILTER_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                id={`project-filter-${key.toLowerCase()}`}
                aria-selected={filter === key}
                className={`filter-btn ${filter === key ? 'active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {t.filters[key]}
              </button>
            ))}
          </div>
        </div>

        {visibleProjects.length === 0 ? (
          <div className="admin-panel" style={{ color: 'var(--text-secondary)' }}>
            {t.empty}
          </div>
        ) : showFlagshipLayout ? (
          <div className="projects-stack">
            {renderCard(visibleProjects[0], true)}
            <div className="projects-grid-3">
              {visibleProjects.slice(1).map((project) => renderCard(project, false))}
            </div>
          </div>
        ) : (
          <div className="projects-grid-2">
            {visibleProjects.map((project) => renderCard(project, false))}
          </div>
        )}
      </div>
    </section>
  );
}
