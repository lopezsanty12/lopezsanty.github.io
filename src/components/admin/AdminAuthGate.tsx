'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { confirmSignIn, fetchAuthSession, getCurrentUser, signIn, signOut } from 'aws-amplify/auth';
import { ArrowLeft, KeyRound, Lock, ShieldAlert, Terminal } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { ensureClientAmplifyConfigured } from '@/lib/amplify-client';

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
  const [newPassword, setNewPassword] = useState('');
  const [needsNewPassword, setNeedsNewPassword] = useState(false);
  const [missingGroupUser, setMissingGroupUser] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const verifyAdminSession = async () => {
    const user = await getCurrentUser();
    const session = await fetchAuthSession();
    const rawGroups = session.tokens?.accessToken?.payload?.['cognito:groups'];
    const groups = Array.isArray(rawGroups) ? rawGroups.map(String) : [];

    const displayEmail =
      String(session.tokens?.idToken?.payload?.email ?? '') || user.signInDetails?.loginId || user.username;

    if (!groups.includes('Admins')) {
      setMissingGroupUser(displayEmail);
      return;
    }

    setMissingGroupUser(null);
    onAuthenticated({ email: displayEmail, isPreview: false });
  };

  useEffect(() => {
    if (!isAmplifyLive) {
      setChecking(false);
      return;
    }

    ensureClientAmplifyConfigured();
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
      const result = await signIn({
        username: email.trim(),
        password,
      });

      if (result.nextStep.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        setNeedsNewPassword(true);
        return;
      }

      if (result.isSignedIn) {
        await verifyAdminSession();
      } else {
        setError(`Paso adicional requerido por Cognito: ${result.nextStep.signInStep}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Cognito.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmNewPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const result = await confirmSignIn({ challengeResponse: newPassword });
      if (result.isSignedIn) {
        setNeedsNewPassword(false);
        await verifyAdminSession();
      } else {
        setError(`Paso adicional requerido: ${result.nextStep.signInStep}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOutNonAdmin = async () => {
    await signOut();
    setMissingGroupUser(null);
    setPassword('');
    setNewPassword('');
  };

  if (checking) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card" style={{ textAlign: 'center' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Verificando sesión Cognito...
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
              Consola Admin · Amplify Gen 2
            </h1>
            <p style={{ margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              Este entorno aún no tiene un <code className="mono">amplify_outputs.json</code> desplegado.
              Para habilitar Cognito Auth, DynamoDB y S3 en vivo ejecuta:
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
            npx ampx sandbox
          </div>

          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            O conecta la rama <code className="mono">redesign/amplify-nextjs</code> en AWS Amplify Console,
            crea tu usuario en Cognito y asígnalo al grupo <code className="mono">Admins</code>.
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

  if (missingGroupUser) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--warn)' }}>
            <ShieldAlert size={22} />
            <strong>Permisos insuficientes</strong>
          </div>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
            Iniciaste sesión como <strong className="mono">{missingGroupUser}</strong>, pero tu usuario no
            pertenece al grupo Cognito <code className="mono">Admins</code>.
          </p>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            En AWS Console → Cognito → User Pool → Groups → <strong>Admins</strong>, agrega este usuario y
            vuelve a iniciar sesión.
          </p>
          <button type="button" className="btn btn-secondary" onClick={handleSignOutNonAdmin}>
            Cerrar sesión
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
            COGNITO AUTH
          </span>
          <Link href="/" className="text-link-btn" style={{ fontSize: '0.82rem' }}>
            <ArrowLeft size={14} />
            Sitio
          </Link>
        </div>

        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
            {needsNewPassword ? 'Define tu nueva contraseña' : 'Acceso de Administrador'}
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {needsNewPassword
              ? 'Cognito requiere reemplazar la contraseña temporal en tu primer ingreso.'
              : 'Solo usuarios del grupo Admins pueden editar contenido y archivos en S3.'}
          </p>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {needsNewPassword ? (
          <form onSubmit={handleConfirmNewPassword} className="form-grid">
            <div className="field">
              <label htmlFor="admin-new-password">Nueva contraseña</label>
              <input
                id="admin-new-password"
                type="password"
                className="input"
                required
                minLength={8}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Mínimo 8 caracteres (mayúsculas, número y símbolo)"
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <KeyRound size={15} />
              {submitting ? 'Actualizando...' : 'Confirmar y entrar'}
            </button>
          </form>
        ) : (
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
        )}
      </div>
    </div>
  );
}
