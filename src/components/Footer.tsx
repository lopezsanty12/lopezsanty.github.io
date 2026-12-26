'use client';

import Link from 'next/link';
import { Lock } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { UI_COPY } from '@/lib/i18n';
import { sanitizeHttpUrl, sanitizeMailtoHref } from '@/lib/security';
import type { Locale, SiteProfileData } from '@/lib/types';

interface FooterProps {
  locale: Locale;
  profile: SiteProfileData;
}

export default function Footer({ locale, profile }: FooterProps) {
  const t = UI_COPY[locale].footer;
  const year = new Date().getFullYear();
  const safeMailto = sanitizeMailtoHref(profile.email);
  const safeGithubUrl = sanitizeHttpUrl(profile.githubUrl);
  const safeLinkedinUrl = sanitizeHttpUrl(profile.linkedinUrl);

  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand-row">
          <BrandLogo height={18} className="footer-brand-svg" />
          <span>
            © {year} <strong style={{ color: 'var(--text)' }}>Santiago López</strong> ·{' '}
            {profile.domain}. {t.rights}
          </span>
        </div>
        <div className="footer-links">
          <a href={safeMailto}>{profile.email}</a>
          {safeGithubUrl && (
            <a href={safeGithubUrl} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
          {safeLinkedinUrl && (
            <a href={safeLinkedinUrl} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          )}
          <Link href="/admin" className="footer-admin-icon" aria-label="Admin" title="Admin">
            <Lock size={14} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
