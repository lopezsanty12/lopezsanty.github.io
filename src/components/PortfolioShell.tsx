'use client';

import { useEffect, useRef, useState } from 'react';
import { isS3StoragePath, resolveAssetUrl } from '@/lib/backend-client';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import type {
  Locale,
  PortfolioData,
  ProjectData,
  ResolvedPortfolioAssets,
  Theme,
} from '@/lib/types';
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
  initialAssets?: ResolvedPortfolioAssets;
  isAmplifyLive: boolean;
}

export default function PortfolioShell({
  initialData,
  initialAssets,
  isAmplifyLive,
}: PortfolioShellProps) {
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

  const avatarIsS3 = isS3StoragePath(initialData.profile.avatarStoragePath);
  const [selectedProject, setSelectedProject] = useState<ProjectData | null>(null);
  const [resolvedCoverUrls, setResolvedCoverUrls] = useState<Record<string, string>>(
    initialAssets?.projectCoverUrls ?? {}
  );
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string>(
    initialAssets?.avatarUrl ||
      (!avatarIsS3 ? initialData.profile.avatarStoragePath || '/assets/profile.png' : '')
  );
  const [resolvedCvUrl, setResolvedCvUrl] = useState<string>(initialAssets?.cvUrl || '');
  const avatarRetriedRef = useRef(false);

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

  // Fallback client resolution only for S3 assets that were not already signed during SSR.
  useEffect(() => {
    let active = true;

    async function resolveMissingStorageAssets() {
      const needsAvatar = avatarIsS3 && !initialAssets?.avatarUrl;
      const needsCv = isS3StoragePath(initialData.profile.cvStoragePath) && !initialAssets?.cvUrl;
      const projectsNeedingCover = initialData.projects.filter((project) => {
        const key = project.id ?? project.slug;
        return isS3StoragePath(project.coverImagePath) && !initialAssets?.projectCoverUrls?.[key];
      });

      if (!needsAvatar && !needsCv && projectsNeedingCover.length === 0) {
        return;
      }

      if (needsAvatar) {
        const url = await resolveAssetUrl(initialData.profile.avatarStoragePath);
        if (active && url) setResolvedAvatarUrl(url);
      }

      if (needsCv) {
        const url = await resolveAssetUrl(initialData.profile.cvStoragePath);
        if (active && url) setResolvedCvUrl(url);
      }

      if (projectsNeedingCover.length > 0) {
        const entries = await Promise.all(
          projectsNeedingCover.map(async (project) => {
            const key = project.id ?? project.slug;
            const url = await resolveAssetUrl(project.coverImagePath);
            return [key, url] as const;
          })
        );

        if (active) {
          const updates: Record<string, string> = {};
          for (const [k, v] of entries) {
            if (v) updates[k] = v;
          }
          if (Object.keys(updates).length > 0) {
            setResolvedCoverUrls((prev) => ({ ...prev, ...updates }));
          }
        }
      }
    }

    void resolveMissingStorageAssets();
    return () => {
      active = false;
    };
  }, [
    avatarIsS3,
    initialAssets,
    initialData.profile.avatarStoragePath,
    initialData.profile.cvStoragePath,
    initialData.projects,
  ]);

  const handleAvatarError = () => {
    if (!avatarIsS3 || avatarRetriedRef.current) return;
    avatarRetriedRef.current = true;
    void resolveAssetUrl(initialData.profile.avatarStoragePath).then((url) => {
      if (url) setResolvedAvatarUrl(url);
    });
  };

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
      (!isS3StoragePath(selectedProject.coverImagePath) &&
      (selectedProject.coverImagePath.startsWith('/') ||
        selectedProject.coverImagePath.startsWith('http'))
        ? selectedProject.coverImagePath
        : '')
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
          onAvatarError={handleAvatarError}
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
