'use client';

import Link from 'next/link';
import { Lock } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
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
        <div className="footer-brand-row">
          <BrandLogo height={18} className="footer-brand-svg" />
          <span>
            © {year} <strong style={{ color: 'var(--text)' }}>Santiago López</strong> · {profile.domain}.{' '}
            {t.rights}
          </span>
        </div>
        <div className="footer-links">
          <a href={`mailto:${profile.email}`}>{profile.email}</a>
          <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <Link href="/admin" className="footer-admin-icon" aria-label="Admin" title="Admin">
            <Lock size={14} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
