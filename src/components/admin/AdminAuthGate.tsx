'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, Terminal } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { getBackendClient, setAdminSessionHint } from '@/lib/backend-client';

interface AdminSessionInfo {
  email: string;
  isPreview: boolean;
}

interface AdminAuthGateProps {
  isAmplifyLive: boolean;
  notice?: string;
  onAuthenticated: (session: AdminSessionInfo) => void;
}

type TwoFactorMethod = 'totp' | 'backup';

const GENERIC_LOGIN_ERROR = 'Credenciales inválidas. Verifica tus datos e intenta de nuevo.';
const GENERIC_2FA_ERROR = 'Código de verificación inválido o vencido.';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export default function AdminAuthGate({
  isAmplifyLive,
  notice,
  onAuthenticated,
}: AdminAuthGateProps) {
  const [checking, setChecking] = useState(isAmplifyLive);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Two-factor verification step state
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [availableMethods, setAvailableMethods] = useState<string[]>(['totp', 'backup']);
  const [twoFactorMethod, setTwoFactorMethod] = useState<TwoFactorMethod>('totp');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [trustDevice, setTrustDevice] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');

  const verifyAdminSession = async () => {
    const client = getBackendClient();
    const { data, error: sessionError } = await client.auth.getSession();
    if (sessionError) {
      setAdminSessionHint(false);
      throw new Error('No se pudo verificar la sesión.');
    }

    const userEmail = data.session?.user?.email;
    if (!userEmail) {
      setAdminSessionHint(false);
      return false;
    }

    setAdminSessionHint(true);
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

  const enterTwoFactorStep = (methods?: string[]) => {
    const hasTotp = !methods || methods.length === 0 || methods.includes('totp');
    const filtered = hasTotp ? ['totp', 'backup'] : ['backup'];
    setAvailableMethods(filtered);
    setTwoFactorMethod(hasTotp ? 'totp' : 'backup');
    setTwoFactorCode('');
    setTwoFactorRequired(true);
    setInfoMsg(
      'Tu cuenta tiene verificación en 2 pasos activa. Confirma tu identidad para continuar.'
    );
  };

  const resetToPrimaryLogin = () => {
    setTwoFactorRequired(false);
    setTwoFactorCode('');
    setInfoMsg('');
    setError('');
  };

  const handlePasswordSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const client = getBackendClient();
      const { data, error: signInError } = await client.auth.signIn.email({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(GENERIC_LOGIN_ERROR);
        return;
      }

      if (data?.twoFactorRedirect) {
        setPassword('');
        setShowPassword(false);
        enterTwoFactorStep(data.twoFactorMethods);
        return;
      }

      setPassword('');
      setShowPassword(false);
      const ok = await verifyAdminSession();
      if (!ok) {
        setError('No se pudo iniciar la sesión. Intenta nuevamente.');
      }
    } catch {
      setError(GENERIC_LOGIN_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const client = getBackendClient();
      const code = twoFactorCode.trim();
      const res =
        twoFactorMethod === 'totp'
          ? await client.auth.twoFactor.verifyTotp({ code, trustDevice })
          : await client.auth.twoFactor.verifyBackupCode({ code, trustDevice });

      if (res.error) {
        setError(GENERIC_2FA_ERROR);
        return;
      }

      const ok = await verifyAdminSession();
      if (!ok) {
        setError('No se pudo iniciar la sesión. Intenta nuevamente.');
      }
    } catch {
      setError(GENERIC_2FA_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="admin-auth-wrap">
        <div className="admin-auth-card" style={{ textAlign: 'center' }}>
          <p className="mono" style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Verificando sesión...
          </p>
        </div>
      </div>
    );
  }

  if (!isAmplifyLive && IS_PRODUCTION) {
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
              ACCESO RESTRINGIDO
            </span>
            <Link href="/" className="text-link-btn" style={{ fontSize: '0.82rem' }}>
              <ArrowLeft size={14} />
              Sitio
            </Link>
          </div>

          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
              Servicio temporalmente no disponible
            </h1>
            <p style={{ margin: '10px 0 0', color: 'var(--text-secondary)', fontSize: '0.93rem' }}>
              El panel de administración no está disponible en este momento. Intenta nuevamente más
              tarde.
            </p>
          </div>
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
              Este entorno aún no tiene configuradas{' '}
              <code className="mono">AMPLIFY_BACKEND_URL</code> ni{' '}
              <code className="mono">AMPLIFY_BACKEND_PUBLISHABLE_KEY</code>. Para probar el backend
              local con PostgreSQL 17 y Better Auth ejecuta:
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
            O conecta la rama <code className="mono">redesign/amplify-nextjs</code> en AWS Amplify
            Console y crea tu usuario administrador en <strong>Authentication</strong> (el registro
            público está deshabilitado).
          </p>

          <button
            type="button"
            id="enter-admin-preview-btn"
            className="btn btn-primary"
            onClick={() => onAuthenticated({ email: 'preview@ejemplo.com', isPreview: true })}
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
            {twoFactorRequired ? <ShieldCheck size={12} /> : <Lock size={12} />}
            {twoFactorRequired ? 'VERIFICACIÓN 2FA' : 'ACCESO RESTRINGIDO'}
          </span>
          <Link href="/" className="text-link-btn" style={{ fontSize: '0.82rem' }}>
            <ArrowLeft size={14} />
            Sitio
          </Link>
        </div>

        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', letterSpacing: '-0.02em' }}>
            {twoFactorRequired ? 'Verificación en 2 pasos' : 'Acceso de Administrador'}
          </h1>
          <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
            {twoFactorRequired
              ? 'Elige cómo confirmar tu segundo factor de seguridad.'
              : 'Inicia sesión con tus credenciales de administrador.'}
          </p>
        </div>

        {notice && <div className="alert alert-warn">{notice}</div>}
        {infoMsg && <div className="alert alert-ok">{infoMsg}</div>}
        {error && <div className="alert alert-danger">{error}</div>}

        {twoFactorRequired ? (
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="auth-mode-tabs" role="tablist">
              {availableMethods.includes('totp') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={twoFactorMethod === 'totp'}
                  className={`auth-mode-tab ${twoFactorMethod === 'totp' ? 'active' : ''}`}
                  onClick={() => {
                    setTwoFactorMethod('totp');
                    setTwoFactorCode('');
                    setError('');
                  }}
                >
                  App (TOTP)
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={twoFactorMethod === 'backup'}
                className={`auth-mode-tab ${twoFactorMethod === 'backup' ? 'active' : ''}`}
                onClick={() => {
                  setTwoFactorMethod('backup');
                  setTwoFactorCode('');
                  setError('');
                }}
              >
                Respaldo
              </button>
            </div>

            <form onSubmit={handleVerifyTwoFactor} className="form-grid">
              <div className="field">
                <label htmlFor="admin-2fa-code">
                  {twoFactorMethod === 'totp'
                    ? 'Código de 6 dígitos de tu app autenticadora'
                    : 'Código de respaldo (un solo uso)'}
                </label>
                <input
                  id="admin-2fa-code"
                  type="text"
                  className="input mono"
                  required
                  autoComplete="one-time-code"
                  inputMode={twoFactorMethod === 'backup' ? 'text' : 'numeric'}
                  value={twoFactorCode}
                  onChange={(event) => setTwoFactorCode(event.target.value)}
                  placeholder={twoFactorMethod === 'backup' ? 'Ej: abcd-ef12' : '123456'}
                />
              </div>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: '0.86rem',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={trustDevice}
                  onChange={(event) => setTrustDevice(event.target.checked)}
                />
                Confiar en este dispositivo
              </label>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <ShieldCheck size={15} />
                {submitting ? 'Verificando...' : 'Confirmar y entrar'}
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={resetToPrimaryLogin}
                disabled={submitting}
              >
                <ArrowLeft size={14} />
                Volver al inicio de sesión
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={handlePasswordSignIn} className="form-grid">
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
                placeholder="correo@ejemplo.com"
              />
            </div>
            <div className="field">
              <label htmlFor="admin-password">Contraseña</label>
              <div className="input-password-wrap">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  type="button"
                  className="input-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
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
