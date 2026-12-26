'use client';

import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import AdminSessionBar from '@/components/AdminSessionBar';
import BrandLogo from '@/components/BrandLogo';
import { UI_COPY } from '@/lib/i18n';
import type { Locale, Theme } from '@/lib/types';

interface NavbarProps {
  locale: Locale;
  theme: Theme;
  isAmplifyLive: boolean;
  onLocaleChange: (next: Locale) => void;
  onThemeToggle: () => void;
}

export default function Navbar({
  locale,
  theme,
  isAmplifyLive,
  onLocaleChange,
  onThemeToggle,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = UI_COPY[locale].nav;

  const links = [
    { href: '#about', label: t.about },
    { href: '#services', label: t.services },
    { href: '#projects', label: t.projects },
    { href: '#experience', label: t.experience },
    { href: '#contact', label: t.contact },
  ];

  return (
    <header className="site-header">
      <AdminSessionBar isAmplifyLive={isAmplifyLive} locale={locale} />
      <div className="container nav-inner">
        <a href="#top" className="brand-mark" aria-label="Santiago López">
          <BrandLogo height={24} className="brand-logo-svg" />
          <span className="brand-wordmark">Santiago López</span>
        </a>

        <nav
          className="nav-links"
          aria-label={locale === 'es' ? 'Navegación principal' : 'Primary navigation'}
        >
          {links.map((item) => (
            <a key={item.href} href={item.href} className="nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <div className="locale-switch" role="group" aria-label="Language selector">
            <button
              type="button"
              id="lang-es-btn"
              className={`locale-btn ${locale === 'es' ? 'active' : ''}`}
              onClick={() => onLocaleChange('es')}
              aria-pressed={locale === 'es'}
            >
              ES
            </button>
            <button
              type="button"
              id="lang-en-btn"
              className={`locale-btn ${locale === 'en' ? 'active' : ''}`}
              onClick={() => onLocaleChange('en')}
              aria-pressed={locale === 'en'}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            id="theme-toggle-btn"
            className="icon-btn"
            onClick={onThemeToggle}
            aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
            title={theme === 'dark' ? t.themeToLight : t.themeToDark}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <a href="#contact" className="btn btn-primary btn-sm nav-cta-desktop">
            {t.cta}
          </a>

          <button
            type="button"
            id="mobile-menu-toggle"
            className="icon-btn nav-mobile-toggle"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? t.menuClose : t.menuOpen}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <div id="mobile-nav-drawer" className={`mobile-drawer ${menuOpen ? 'open' : ''}`}>
        {links.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="mobile-nav-link"
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
        <a
          href="#contact"
          className="btn btn-primary mobile-nav-cta"
          onClick={() => setMenuOpen(false)}
        >
          {t.cta}
        </a>
      </div>
    </header>
  );
}
