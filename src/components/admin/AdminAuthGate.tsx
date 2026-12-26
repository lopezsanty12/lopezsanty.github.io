'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Terminal } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { getBackendClient } from '@/lib/backend-client';

interface AdminSessionInfo {
  email: string;
  isPreview: boolean;
}

interface AdminAuthGateProps {
  isAmplifyLive: boolean;
  notice?: string;
  onAuthenticated: (session: AdminSessionInfo) => void;
}

type PrimaryLoginMode = 'password' | 'emailOtp';
type TwoFactorMethod = 'totp' | 'otp' | 'backup';

export default function AdminAuthGate({
  isAmplifyLive,
  notice,
  onAuthenticated,
}: AdminAuthGateProps) {
  const [checking, setChecking] = useState(isAmplifyLive);
  const [loginMode, setLoginMode] = useState<PrimaryLoginMode>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpCode, setEmailOtpCode] = useState('');

  // Two-factor verification step state
  const [twoFactorRequired, setTwoFactorRequired] = useState(false);
  const [availableMethods, setAvailableMethods] = useState<string[]>(['totp', 'backup']);
  const [twoFactorMethod, setTwoFactorMethod] = useState<TwoFactorMethod>('totp');
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [twoFactorOtpSent, setTwoFactorOtpSent] = useState(false);
  const [trustDevice, setTrustDevice] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [infoMsg, setInfoMsg] = useState('');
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

  const enterTwoFactorStep = (methods?: string[]) => {
    const list = methods && methods.length > 0 ? methods : ['totp'];
    setAvailableMethods(list);
    if (list.includes('totp')) {
      setTwoFactorMethod('totp');
    } else if (list.includes('otp')) {
      setTwoFactorMethod('otp');
    } else {
      setTwoFactorMethod('backup');
    }
    setTwoFactorCode('');
    setTwoFactorOtpSent(false);
    setTwoFactorRequired(true);
    setInfoMsg(
      'Tu cuenta tiene verificación en 2 pasos activa. Confirma tu identidad para continuar.'
    );
  };

  const resetToPrimaryLogin = () => {
    setTwoFactorRequired(false);
    setTwoFactorCode('');
    setTwoFactorOtpSent(false);
    setEmailOtpSent(false);
    setEmailOtpCode('');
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
        setError(signInError.message || 'Credenciales inválidas o error al iniciar sesión.');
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
        setError('La sesión se creó, pero no se encontró un usuario activo.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al iniciar sesión con Amplify Auth.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendLoginOtp = async () => {
    if (!email.trim()) {
      setError('Ingresa tu correo electrónico primero.');
      return;
    }
    setError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const { error: sendError } = await getBackendClient().auth.emailOtp.sendVerificationOtp({
        email: email.trim(),
      });
      if (sendError) {
        setError(sendError.message || 'No se pudo enviar el código de acceso.');
        return;
      }
      setEmailOtpSent(true);
      setInfoMsg('Si la cuenta existe, enviamos un código de 6 dígitos a tu correo.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al solicitar el código.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailOtpSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!emailOtpSent) {
      await handleSendLoginOtp();
      return;
    }
    setError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const { data, error: verifyError } = await getBackendClient().auth.signIn.emailOtp({
        email: email.trim(),
        otp: emailOtpCode.trim(),
      });

      if (verifyError) {
        setError(verifyError.message || 'Código inválido o vencido.');
        return;
      }

      if (data?.twoFactorRedirect) {
        enterTwoFactorStep(data.twoFactorMethods);
        return;
      }

      const ok = await verifyAdminSession();
      if (!ok) {
        setError('La sesión se creó, pero no se encontró un usuario activo.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al verificar el código.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendTwoFactorEmailOtp = async () => {
    setError('');
    setInfoMsg('');
    setSubmitting(true);

    try {
      const { error: sendError } = await getBackendClient().auth.twoFactor.sendOtp({ trustDevice });
      if (sendError) {
        setError(sendError.message || 'No se pudo enviar el código 2FA por correo.');
        return;
      }
      setTwoFactorOtpSent(true);
      setInfoMsg('Código de verificación enviado a tu correo (expira en 3 minutos).');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al enviar el código 2FA.');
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
      let verifyError: { message?: string } | null = null;

      if (twoFactorMethod === 'totp') {
        const res = await client.auth.twoFactor.verifyTotp({ code, trustDevice });
        verifyError = res.error;
      } else if (twoFactorMethod === 'otp') {
        const res = await client.auth.twoFactor.verifyOtp({ code, trustDevice });
        verifyError = res.error;
      } else {
        const res = await client.auth.twoFactor.verifyBackupCode({ code, trustDevice });
        verifyError = res.error;
      }

      if (verifyError) {
        setError(verifyError.message || 'Código de verificación inválido.');
        return;
      }

      const ok = await verifyAdminSession();
      if (!ok) {
        setError('Verificación aceptada, pero no se encontró una sesión activa.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error durante la verificación en 2 pasos.');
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
            {twoFactorRequired ? <ShieldCheck size={12} /> : <Lock size={12} />}
            {twoFactorRequired ? 'VERIFICACIÓN 2FA' : 'AMPLIFY AUTH'}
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
              : 'Inicia sesión con tu cuenta autorizada. El registro público está deshabilitado.'}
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
              {availableMethods.includes('otp') && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={twoFactorMethod === 'otp'}
                  className={`auth-mode-tab ${twoFactorMethod === 'otp' ? 'active' : ''}`}
                  onClick={() => {
                    setTwoFactorMethod('otp');
                    setTwoFactorCode('');
                    setError('');
                  }}
                >
                  Correo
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
              {twoFactorMethod === 'otp' && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSendTwoFactorEmailOtp}
                  disabled={submitting}
                >
                  <Mail size={14} />
                  {twoFactorOtpSent ? 'Reenviar código al correo' : 'Enviar código al correo'}
                </button>
              )}

              <div className="field">
                <label htmlFor="admin-2fa-code">
                  {twoFactorMethod === 'totp'
                    ? 'Código de 6 dígitos de tu app autenticadora'
                    : twoFactorMethod === 'otp'
                      ? 'Código enviado a tu correo'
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
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="auth-mode-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'password'}
                className={`auth-mode-tab ${loginMode === 'password' ? 'active' : ''}`}
                onClick={() => {
                  setLoginMode('password');
                  setError('');
                  setInfoMsg('');
                }}
              >
                <Lock size={13} />
                Contraseña
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'emailOtp'}
                className={`auth-mode-tab ${loginMode === 'emailOtp' ? 'active' : ''}`}
                onClick={() => {
                  setLoginMode('emailOtp');
                  setError('');
                  setInfoMsg('');
                }}
              >
                <Mail size={13} />
                Código por correo
              </button>
            </div>

            {loginMode === 'password' ? (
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
                    placeholder="slopez@lopezsanty.com"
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
            ) : (
              <form onSubmit={handleEmailOtpSignIn} className="form-grid">
                <div className="field">
                  <label htmlFor="admin-otp-email">Correo electrónico</label>
                  <input
                    id="admin-otp-email"
                    type="email"
                    className="input"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="slopez@lopezsanty.com"
                  />
                </div>

                {emailOtpSent && (
                  <div className="field">
                    <label htmlFor="admin-email-otp-code">Código de 6 dígitos</label>
                    <input
                      id="admin-email-otp-code"
                      type="text"
                      className="input mono"
                      required
                      autoComplete="one-time-code"
                      inputMode="numeric"
                      value={emailOtpCode}
                      onChange={(event) => setEmailOtpCode(event.target.value)}
                      placeholder="123456"
                    />
                  </div>
                )}

                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  <KeyRound size={15} />
                  {submitting
                    ? 'Procesando...'
                    : emailOtpSent
                      ? 'Verificar código y entrar'
                      : 'Enviar código de acceso'}
                </button>

                {emailOtpSent && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleSendLoginOtp}
                    disabled={submitting}
                  >
                    Reenviar código
                  </button>
                )}
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
