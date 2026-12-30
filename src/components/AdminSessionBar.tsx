'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, ShieldCheck } from 'lucide-react';
import { getBackendClient, hasAdminSessionHint, setAdminSessionHint } from '@/lib/backend-client';
import type { Locale } from '@/lib/types';

interface AdminSessionBarProps {
  isAmplifyLive: boolean;
  locale: Locale;
}

export default function AdminSessionBar({ isAmplifyLive, locale }: AdminSessionBarProps) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!isAmplifyLive || !hasAdminSessionHint()) {
      return;
    }

    let active = true;
    async function checkSession() {
      try {
        const { data } = await getBackendClient().auth.getSession();
        const email = data.session?.user?.email;
        if (!active) return;
        if (email) {
          setAdminEmail(email);
        } else {
          setAdminSessionHint(false);
        }
      } catch {
        // Stay hidden for public visitors or if the backend is paused/unavailable.
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, [isAmplifyLive]);

  if (!adminEmail) {
    return null;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await getBackendClient().auth.signOut();
    } catch {
      // Clear local session indicator even if network sign-out fails.
    } finally {
      setAdminSessionHint(false);
      setAdminEmail(null);
      setSigningOut(false);
    }
  };

  return (
    <div
      className="admin-session-bar"
      role="region"
      aria-label={locale === 'es' ? 'Sesión de administrador activa' : 'Active admin session'}
    >
      <div className="container admin-session-inner">
        <div className="admin-session-info">
          <span className="admin-session-dot" aria-hidden="true" />
          <strong className="admin-session-label">
            <span className="admin-ribbon-text-full">
              {locale === 'es' ? 'Sesión Admin' : 'Admin Session'}
            </span>
            <span className="admin-ribbon-text-short">Admin</span>
          </strong>
          <span className="admin-session-email mono">{adminEmail}</span>
        </div>

        <div className="admin-session-actions">
          <Link href="/admin" className="admin-ribbon-btn admin-ribbon-btn-primary">
            <ShieldCheck size={13} />
            <span className="admin-ribbon-text-full">
              {locale === 'es' ? 'Panel Admin' : 'Admin Panel'}
            </span>
            <span className="admin-ribbon-text-short">Admin</span>
          </Link>
          <button
            type="button"
            className="admin-ribbon-btn"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            <LogOut size={13} />
            <span className="admin-ribbon-text-full">
              {locale === 'es' ? 'Cerrar sesión' : 'Sign out'}
            </span>
            <span className="admin-ribbon-text-short">{locale === 'es' ? 'Salir' : 'Exit'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
