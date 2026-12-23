'use client';

import Link from 'next/link';
import { UI_COPY } from '@/lib/i18n';
import type { Locale, SiteProfileData } from '@/lib/types';

interface FooterProps {
  locale: Locale;
  profile: SiteProfileData;
}

export default function Footer({ locale, profile }: FooterProps) {
  const t = UI_COPY[locale].footer;
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong style={{ color: 'var(--text)' }}>{profile.fullName}</strong> · © {year}. {t.rights}
        </div>
        <div className="footer-links">
          <span className="mono" style={{ fontSize: '0.78rem' }}>
            {t.builtWith}
          </span>
          <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <Link href="/admin">{t.adminLink}</Link>
        </div>
      </div>
    </footer>
  );
}
