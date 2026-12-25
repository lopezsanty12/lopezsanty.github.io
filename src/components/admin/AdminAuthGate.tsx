'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, Terminal } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { getBackendClient } from '@/lib/backend-client';

interface AdminSessionInfo {
  email: string;
  isPreview: boolean;
}

interface AdminAuthGateProps {
  isAmplifyLive: boolean;
  onAuthenticated: (session: AdminSessionInfo) => void;
}

export default function AdminAuthGate({ isAmplifyLive, onAuthenticated }: AdminAuthGateProps) {
  const [checking, setChecking] = useState(isAmplifyLive);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const verifyAdminSession = async () => {
    const client = getBackendClient();
    const { data, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      throw new Error(sessionError.message || 'No se pudo verificar la sesión.');
    }

    const userEmail = data.session?.user?.email;
    if (!userEmail) {
      return false;
    }

    onAuthenticated({ email: userEmail, isPreview: false });
    return true;
  };

  useEffect(() => {
    if (!isAmplifyLive) {
      setChecking(false);
      return;
    }

    let active = true;

    verifyAdminSession()
      .catch(() => {
        // Not signed in yet; display login form.
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAmplifyLive]);

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const client = getBackendClient();
      const { error: signInError } = await client.auth.signIn.email({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || 'Credenciales inválidas o error al iniciar sesión.');
        return;
      }

      const ok = await verifyAdminSession();
      if (!ok) {
        setError('La sesión se creó, pero no se encontró un usuario activo.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Amplify Auth.');
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card" style={{ textAlign: 'center' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Verificando sesión Amplify Auth...
          </p>
        </div>
      </div>
    );
  }

  if (!isAmplifyLive) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card">
          <div className="admin-brand-row">
            <BrandLogo height={24} className="brand-logo-svg" />
            <span>Santiago López · Admin</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span className="status-badge preview">
              <Terminal size={13} />
              BACKEND PENDIENTE DE DESPLIEGUE
            </span>
            <Link href="/" className="text-link-btn" style={{ fontSize: '0.82rem' }}>
              <ArrowLeft size={14} />
              Sitio
            </Link>
          </div>

          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
              Consola Admin · Amplify Gen 3
            </h1>
            <p style={{ margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              Este entorno aún no tiene configuradas <code className="mono">AMPLIFY_BACKEND_URL</code> ni{' '}
              <code className="mono">AMPLIFY_BACKEND_PUBLISHABLE_KEY</code>. Para probar el backend local
              con PostgreSQL 17 y Better Auth ejecuta:
            </p>
          </div>

          <div
            className="mono"
            style={{
              background: 'var(--surface-inset)',
              border: '1px solid var(--border-strong)',
              borderRadius: 'var(--radius-md)',
              padding: '12px 14px',
              fontSize: '0.82rem',
              color: 'var(--accent)',
            }}
          >
            aws amplifygen3 local run
          </div>

          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            O conecta la rama <code className="mono">redesign/amplify-nextjs</code> en AWS Amplify Console
            y crea tu usuario administrador en <strong>Authentication</strong> (el registro público está
            deshabilitado).
          </p>

          <button
            type="button"
            id="enter-admin-preview-btn"
            className="btn btn-primary"
            onClick={() => onAuthenticated({ email: 'preview@lopezsanty.com', isPreview: true })}
          >
            Explorar consola en modo vista previa local
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-auth-wrap">
      <div className="admin-auth-card">
        <div className="admin-brand-row">
          <BrandLogo height={24} className="brand-logo-svg" />
          <span>Santiago López · Admin</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span className="status-badge live">
            <Lock size={12} />
            AMPLIFY AUTH
          </span>
          <Link href="/" className="text-link-btn" style={{ fontSize: '0.82rem' }}>
            <ArrowLeft size={14} />
            Sitio
          </Link>
        </div>

        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
            Acceso de Administrador
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            Inicia sesión con tu cuenta creada en Amplify Console → Authentication. El registro público
            está deshabilitado.
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSignIn} className="form-grid">
          <div className="field">
            <label htmlFor="admin-email">Correo electrónico</label>
            <input
              id="admin-email"
              type="email"
              className="input"
              required
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="slopez@lopezsanty.com"
            />
          </div>
          <div className="field">
            <label htmlFor="admin-password">Contraseña</label>
            <input
              id="admin-password"
              type="password"
              className="input"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Lock size={15} />
            {submitting ? 'Verificando...' : 'Iniciar sesión'}
          </button>
        </form>
      </div>
    </div>
  );
}
