'use client';

import { useState } from 'react';
import { Check, Copy, Github, Globe, Linkedin, Mail, Send } from 'lucide-react';
import { submitContactMessageAction } from '@/app/actions';
import { UI_COPY, pickLocale } from '@/lib/i18n';
import { sanitizeHttpUrl, sanitizeMailtoHref } from '@/lib/security';
import type { Locale, ServiceData, SiteProfileData } from '@/lib/types';

interface ContactSectionProps {
  locale: Locale;
  profile: SiteProfileData;
  services: ServiceData[];
}

export default function ContactSection({ locale, profile, services }: ContactSectionProps) {
  const t = UI_COPY[locale].contact;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [serviceInterest, setServiceInterest] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatus(null);
    setSubmitting(true);

    try {
      const result = await submitContactMessageAction({
        name,
        email,
        organization,
        serviceInterest,
        message,
        locale,
        website,
      });

      if (!result.ok) {
        if (result.errorCode === 'INVALID_NAME') {
          setStatus({ kind: 'error', text: t.form.validationName });
        } else if (result.errorCode === 'INVALID_EMAIL') {
          setStatus({ kind: 'error', text: t.form.validationEmail });
        } else if (result.errorCode === 'INVALID_MESSAGE') {
          setStatus({ kind: 'error', text: t.form.validationMessage });
        } else if (result.errorCode === 'RATE_LIMITED') {
          setStatus({ kind: 'error', text: t.form.rateLimited });
        } else {
          setStatus({ kind: 'error', text: t.form.errorGeneric });
        }
        return;
      }

      setStatus({ kind: 'ok', text: t.form.success });
      setName('');
      setEmail('');
      setOrganization('');
      setServiceInterest('');
      setMessage('');
      setWebsite('');
    } catch {
      setStatus({ kind: 'error', text: t.form.errorGeneric });
    } finally {
      setSubmitting(false);
    }
  };

  const safeEmailHref = sanitizeMailtoHref(profile.email);
  const safeWebsiteUrl = sanitizeHttpUrl(`https://${profile.domain}`);
  const safeGithubUrl = sanitizeHttpUrl(profile.githubUrl);
  const safeLinkedinUrl = sanitizeHttpUrl(profile.linkedinUrl);
  const mailtoHref = sanitizeMailtoHref(
    profile.email,
    serviceInterest || (locale === 'es' ? 'Consulta profesional' : 'Project inquiry'),
    message
  );

  const availability = pickLocale(locale, profile.availabilityEs, profile.availabilityEn);

  return (
    <section id="contact" className="section">
      <div className="container">
        <div className="section-header">
          <p className="eyebrow">{t.eyebrow}</p>
          <h2 className="section-title">{t.title}</h2>
          <p className="section-subtitle">{t.subtitle}</p>
        </div>

        <div className="contact-grid">
          <div className="contact-rows">
            {availability && (
              <div className="contact-row">
                <div className="info-label">{t.availabilityLabel}</div>
                <div className="availability-row">
                  <span className="availability-dot" aria-hidden="true" />
                  <span>{availability}</span>
                </div>
              </div>
            )}

            <div className="contact-row">
              <div className="info-label">{t.emailLabel}</div>
              <div className="email-row">
                <a href={safeEmailHref} className="email-value">
                  {profile.email}
                </a>
                <button
                  type="button"
                  id="copy-email-btn"
                  className="btn btn-secondary btn-sm"
                  onClick={handleCopyEmail}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? t.copied : t.copyEmail}
                </button>
              </div>
            </div>

            {safeWebsiteUrl && (
              <div className="contact-row">
                <div className="info-label">{t.websiteLabel}</div>
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="email-value"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                >
                  <Globe size={16} style={{ color: 'var(--accent)' }} />
                  {profile.domain}
                </a>
              </div>
            )}

            <div className="contact-row">
              <div className="info-label">{t.linksLabel}</div>
              <div className="social-row">
                {safeGithubUrl && (
                  <a
                    href={safeGithubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-link"
                  >
                    <Github size={15} />
                    GitHub
                  </a>
                )}
                {safeLinkedinUrl && (
                  <a
                    href={safeLinkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-link"
                  >
                    <Linkedin size={15} />
                    LinkedIn
                  </a>
                )}
                <a href={safeEmailHref} className="social-link">
                  <Mail size={15} />
                  Email
                </a>
              </div>
            </div>
          </div>

          <div className="form-card">
            <form onSubmit={handleSubmit} className="form-grid" noValidate>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="contact-name">{t.form.name}</label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    className="input"
                    required
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder={t.form.namePlaceholder}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-email">{t.form.email}</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    className="input"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={t.form.emailPlaceholder}
                  />
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="contact-org">{t.form.organization}</label>
                  <input
                    id="contact-org"
                    name="organization"
                    type="text"
                    className="input"
                    value={organization}
                    onChange={(event) => setOrganization(event.target.value)}
                    placeholder={t.form.organizationPlaceholder}
                  />
                </div>
                <div className="field">
                  <label htmlFor="contact-service">{t.form.service}</label>
                  <select
                    id="contact-service"
                    name="serviceInterest"
                    className="select"
                    value={serviceInterest}
                    onChange={(event) => setServiceInterest(event.target.value)}
                  >
                    <option value="">{t.form.servicePlaceholder}</option>
                    {services.map((service) => {
                      const label = pickLocale(locale, service.titleEs, service.titleEn);
                      return (
                        <option key={service.id ?? service.slug} value={label}>
                          {label}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="hp-field" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="contact-message">{t.form.message}</label>
                <textarea
                  id="contact-message"
                  name="message"
                  className="textarea"
                  required
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder={t.form.messagePlaceholder}
                />
              </div>

              {status && (
                <div
                  className={`alert ${status.kind === 'ok' ? 'alert-ok' : 'alert-danger'}`}
                  role="status"
                >
                  {status.text}
                  {status.kind === 'error' && (
                    <>
                      {' '}
                      <a href={mailtoHref} style={{ textDecoration: 'underline', fontWeight: 600 }}>
                        {t.form.mailtoFallback}
                      </a>
                    </>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <button
                  type="submit"
                  id="contact-submit-btn"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  <Send size={15} />
                  {submitting ? t.form.submitting : t.form.submit}
                </button>
                <a href={mailtoHref} className="btn btn-ghost btn-sm">
                  <Mail size={14} />
                  {t.form.mailtoFallback}
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
