'use client';

import { useEffect, useState } from 'react';
import { isS3StoragePath, resolveAssetUrl } from '@/lib/amplify-client';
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

interface PortfolioShellProps {
  initialData: PortfolioData;
  isAmplifyLive: boolean;
}

export default function PortfolioShell({ initialData }: PortfolioShellProps) {
  const [locale, setLocale] = useState<Locale>('es');
  const [theme, setTheme] = useState<Theme>('dark');
  const [selectedProject, setSelectedProject] = useState<ProjectData | null>(null);
  const [resolvedCoverUrls, setResolvedCoverUrls] = useState<Record<string, string>>({});
  const [resolvedAvatarUrl, setResolvedAvatarUrl] = useState<string>(
    initialData.profile.avatarStoragePath.startsWith('/') ||
      initialData.profile.avatarStoragePath.startsWith('http')
      ? initialData.profile.avatarStoragePath
      : '/assets/profile.png'
  );
  const [resolvedCvUrl, setResolvedCvUrl] = useState<string>('');
  const [cvRequestToken, setCvRequestToken] = useState<number>(0);

  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem('portfolio-theme');
      if (storedTheme === 'light' || storedTheme === 'dark') {
        setTheme(storedTheme);
        document.documentElement.setAttribute('data-theme', storedTheme);
      }
      const storedLocale = localStorage.getItem('portfolio-locale');
      if (storedLocale === 'en' || storedLocale === 'es') {
        setLocale(storedLocale);
        document.documentElement.setAttribute('lang', storedLocale);
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
  }, []);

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
  }, [initialData.profile.avatarStoragePath, initialData.profile.cvStoragePath, initialData.projects]);

  const handleLocaleChange = (next: Locale) => {
    setLocale(next);
    document.documentElement.setAttribute('lang', next);
    try {
      localStorage.setItem('portfolio-locale', next);
    } catch {
      // Ignore storage error
    }
  };

  const handleThemeToggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('portfolio-theme', next);
    } catch {
      // Ignore storage error
    }
  };

  const handleRequestCv = () => {
    setCvRequestToken((prev) => prev + 1);
    const contactEl = document.getElementById('contact');
    contactEl?.scrollIntoView({ behavior: 'smooth' });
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
        onLocaleChange={handleLocaleChange}
        onThemeToggle={handleThemeToggle}
      />

      <main id="main-content">
        <HeroSection
          locale={locale}
          profile={initialData.profile}
          resolvedAvatarUrl={resolvedAvatarUrl}
          resolvedCvUrl={resolvedCvUrl}
          onRequestCv={handleRequestCv}
        />

        <section id="about" className="section">
          <div className="container">
            <div className="section-header" style={{ marginBottom: 28 }}>
              <p className="eyebrow">{aboutCopy.eyebrow}</p>
              <h2 className="section-title">{aboutCopy.title}</h2>
            </div>
            <div className="about-grid">
              <p className="about-bio">{bio}</p>
              <aside className="lang-panel">
                <h3>{aboutCopy.languagesTitle}</h3>
                <div className="lang-item">
                  <strong>{aboutCopy.spanishLabel}</strong>
                  <span>{aboutCopy.spanishLevel}</span>
                </div>
                <div className="lang-item">
                  <strong>{aboutCopy.englishLabel}</strong>
                  <span>{aboutCopy.englishLevel}</span>
                </div>
              </aside>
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
          prefillCvRequestToken={cvRequestToken}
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
