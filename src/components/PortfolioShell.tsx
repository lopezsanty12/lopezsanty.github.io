'use client';

import { useEffect, useState } from 'react';
import { isS3StoragePath, resolveAssetUrl } from '@/lib/backend-client';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type { Locale, PortfolioData, ProjectData, Theme } from '@/lib/types';
import ContactSection from './ContactSection';
import ExperienceSection from './ExperienceSection';
import Footer from './Footer';
import HeroSection from './HeroSection';
import Navbar from './Navbar';
import ProjectModal from './ProjectModal';
import ProjectsSection from './ProjectsSection';
import ServicesSection from './ServicesSection';
import StackSection from './StackSection';

const LOCALES = ['es', 'en'] as const;
const THEMES = ['dark', 'light'] as const;

interface PortfolioShellProps {
  initialData: PortfolioData;
  isAmplifyLive: boolean;
}

export default function PortfolioShell({ initialData, isAmplifyLive }: PortfolioShellProps) {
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

  const [selectedProject, setSelectedProject] = useState<ProjectData | null>(null);
  const [resolvedCoverUrls, setResolvedCoverUrls] = useState<Record<string, string>>({});
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string>(
    initialData.profile.avatarStoragePath.startsWith('/') ||
      initialData.profile.avatarStoragePath.startsWith('http')
      ? initialData.profile.avatarStoragePath
      : '/assets/profile.png'
  );
  const [resolvedCvUrl, setResolvedCvUrl] = useState<string>('');

  // Sync locale and theme to <html> attributes only after reading localStorage,
  // preserving the anti-FOUC inline script value during initial mount.
  useEffect(() => {
    if (!localeHydrated) return;
    document.documentElement.setAttribute('lang', locale);
  }, [locale, localeHydrated]);

  useEffect(() => {
    if (!themeHydrated) return;
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme, themeHydrated]);

  // Resolve S3 presigned URLs for avatar, CV and project covers.
  useEffect(() => {
    let active = true;

    async function resolveStorageAssets() {
      if (isS3StoragePath(initialData.profile.avatarStoragePath)) {
        const url = await resolveAssetUrl(initialData.profile.avatarStoragePath);
        if (active && url) setResolvedAvatarUrl(url);
      }

      if (initialData.profile.cvStoragePath) {
        const url = await resolveAssetUrl(initialData.profile.cvStoragePath);
        if (active && url) setResolvedCvUrl(url);
      }

      const entries = await Promise.all(
        initialData.projects.map(async (project) => {
          const key = project.id ?? project.slug;
          if (!isS3StoragePath(project.coverImagePath)) {
            return [key, project.coverImagePath] as const;
          }
          const url = await resolveAssetUrl(project.coverImagePath);
          return [key, url || '/assets/project-web-infra.jpg'] as const;
        })
      );

      if (active) {
        const map: Record<string, string> = {};
        for (const [k, v] of entries) {
          if (v) map[k] = v;
        }
        setResolvedCoverUrls(map);
      }
    }

    resolveStorageAssets();
    return () => {
      active = false;
    };
  }, [
    initialData.profile.avatarStoragePath,
    initialData.profile.cvStoragePath,
    initialData.projects,
  ]);

  const handleLocaleChange = (next: Locale) => {
    setLocaleState(next);
  };

  const handleThemeToggle = () => {
    setThemeState(theme === 'dark' ? 'light' : 'dark');
  };

  const aboutCopy = UI_COPY[locale].about;
  const bio = pickLocale(locale, initialData.profile.bioEs, initialData.profile.bioEn);

  const selectedCoverUrl = selectedProject
    ? resolvedCoverUrls[selectedProject.id ?? selectedProject.slug] ||
      (selectedProject.coverImagePath.startsWith('/') ||
      selectedProject.coverImagePath.startsWith('http')
        ? selectedProject.coverImagePath
        : '/assets/project-web-infra.jpg')
    : '';

  return (
    <>
      <a href="#main-content" className="skip-link">
        {locale === 'es' ? 'Saltar al contenido principal' : 'Skip to main content'}
      </a>

      <Navbar
        locale={locale}
        theme={theme}
        isAmplifyLive={isAmplifyLive}
        onLocaleChange={handleLocaleChange}
        onThemeToggle={handleThemeToggle}
      />

      <main id="main-content">
        <HeroSection
          locale={locale}
          profile={initialData.profile}
          resolvedAvatarUrl={resolvedAvatarUrl}
          resolvedCvUrl={resolvedCvUrl}
        />

        <section id="about" className="section">
          <div className="container">
            <div className="section-header" style={{ marginBottom: 36 }}>
              <p className="eyebrow">{aboutCopy.eyebrow}</p>
              <h2 className="section-title">{aboutCopy.title}</h2>
            </div>
            <div className="about-grid">
              <p className="about-bio">{bio}</p>
              <div className="principles-list">
                {aboutCopy.principles.map((item, idx) => (
                  <div key={item.title} className="principle-row">
                    <span className="principle-num">{String(idx + 1).padStart(2, '0')}</span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <ServicesSection locale={locale} services={initialData.services} />

        <ProjectsSection
          locale={locale}
          projects={initialData.projects}
          resolvedCoverUrls={resolvedCoverUrls}
          onSelectProject={setSelectedProject}
        />

        <ExperienceSection
          locale={locale}
          experiences={initialData.experiences}
          education={initialData.education}
        />

        <StackSection locale={locale} skillCategories={initialData.skillCategories} />

        <ContactSection
          locale={locale}
          profile={initialData.profile}
          services={initialData.services}
        />
      </main>

      <Footer locale={locale} profile={initialData.profile} />

      <ProjectModal
        locale={locale}
        project={selectedProject}
        coverUrl={selectedCoverUrl}
        onClose={() => setSelectedProject(null)}
      />
    </>
  );
}
