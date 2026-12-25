'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOut, ShieldCheck } from 'lucide-react';
import { getBackendClient } from '@/lib/backend-client';
import type { Locale } from '@/lib/types';

interface AdminSessionBarProps {
  isAmplifyLive: boolean;
  locale: Locale;
}

export default function AdminSessionBar({ isAmplifyLive, locale }: AdminSessionBarProps) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!isAmplifyLive) {
      return;
    }

    let active = true;
    async function checkSession() {
      try {
        const { data } = await getBackendClient().auth.getSession();
        const email = data.session?.user?.email;
        if (active && email) {
          setAdminEmail(email);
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
      <div className="admin-session-info">
        <span className="admin-session-dot" aria-hidden="true" />
        <strong className="admin-session-label">Admin</strong>
        <span className="admin-session-email mono">{adminEmail}</span>
      </div>
      <div className="admin-session-actions">
        <Link href="/admin" className="btn btn-primary btn-sm">
          <ShieldCheck size={14} />
          <span>{locale === 'es' ? 'Panel Admin' : 'Admin'}</span>
        </Link>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleSignOut}
          disabled={signingOut}
        >
          <LogOut size={14} />
          <span>{locale === 'es' ? 'Cerrar sesión' : 'Sign out'}</span>
        </button>
      </div>
    </div>
  );
}
