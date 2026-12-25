'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileUp,
  KeyRound,
  Save,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import {
  getBackendClient,
  removePortfolioAsset,
  resolveAssetUrl,
  uploadPortfolioAsset,
} from '@/lib/backend-client';
import type { SiteProfileData } from '@/lib/types';

interface ProfileTabProps {
  profile: SiteProfileData;
  isAmplifyLive: boolean;
  isStorageLive: boolean;
  isPreview: boolean;
  onSave: (profile: SiteProfileData) => Promise<void>;
}

function extractTotpSecret(uri: string): string {
  try {
    return new URL(uri).searchParams.get('secret') ?? '';
  } catch {
    return '';
  }
}

export default function ProfileTab({
  profile,
  isAmplifyLive,
  isStorageLive,
  isPreview,
  onSave,
}: ProfileTabProps) {
  const [draft, setDraft] = useState<SiteProfileData>(profile);
  const [uploadPct, setUploadPct] = useState(0);
  const [cvFeedback, setCvFeedback] = useState('');
  const [cvPreviewUrl, setCvPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);

  // Two-factor (TOTP) state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [tfaPassword, setTfaPassword] = useState('');
  const [tfaSetupUri, setTfaSetupUri] = useState('');
  const [tfaQrDataUrl, setTfaQrDataUrl] = useState('');
  const [tfaBackupCodes, setTfaBackupCodes] = useState<string[]>([]);
  const [tfaVerifyCode, setTfaVerifyCode] = useState('');
  const [tfaBusy, setTfaBusy] = useState(false);
  const [tfaMsg, setTfaMsg] = useState('');
  const [tfaKind, setTfaKind] = useState<'ok' | 'danger'>('ok');
  const [copiedCodes, setCopiedCodes] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwKind, setPwKind] = useState<'ok' | 'danger'>('ok');

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    if (isPreview || !isAmplifyLive) {
      return;
    }

    let active = true;
    async function loadSecurityState() {
      try {
        const { data } = await getBackendClient().auth.getSession();
        if (active && data.session?.user) {
          setTwoFactorEnabled(Boolean(data.session.user.twoFactorEnabled));
        }
      } catch {
        // Ignore transient session lookup error.
      }
    }

    loadSecurityState();
    return () => {
      active = false;
    };
  }, [isAmplifyLive, isPreview]);

  const handleCvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setCvFeedback('Selecciona un archivo PDF válido.');
      return;
    }

    if (isPreview || !isStorageLive) {
      setCvFeedback(
        'S3 se activa al conectar un bucket en Amplify Console → Integrations → Amazon S3 (BUCKET_NAME).'
      );
      return;
    }

    const path = 'public/cv/cv-santiago-lopez.pdf';
    setBusy(true);
    setCvFeedback('Subiendo CV PDF a Amazon S3...');
    try {
      const savedPath = await uploadPortfolioAsset(path, file, 'application/pdf', (pct) =>
        setUploadPct(pct)
      );
      const updated: SiteProfileData = {
        ...draft,
        cvStoragePath: savedPath,
        cvFileName: file.name,
      };
      setDraft(updated);
      await onSave(updated);
      const url = await resolveAssetUrl(savedPath);
      setCvPreviewUrl(url);
      setCvFeedback('CV actualizado en S3 y vinculado al sitio público.');
    } catch (error) {
      setCvFeedback(error instanceof Error ? error.message : 'Error al subir CV a S3.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveCv = async () => {
    if (!draft.cvStoragePath) return;
    setBusy(true);
    try {
      if (!isPreview && isStorageLive) {
        await removePortfolioAsset(draft.cvStoragePath);
      }
      const updated = { ...draft, cvStoragePath: '' };
      setDraft(updated);
      setCvPreviewUrl('');
      await onSave(updated);
      setCvFeedback('Referencia de CV eliminada del sitio público.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault();
    setTfaMsg('');
    if (isPreview || !isAmplifyLive) {
      setTfaKind('danger');
      setTfaMsg('La configuración 2FA está disponible únicamente en el entorno conectado a AWS Amplify Gen 3.');
      return;
    }
    setTfaBusy(true);
    try {
      const { data, error } = await getBackendClient().auth.twoFactor.enable({
        password: tfaPassword,
        issuer: 'Santiago Lopez',
      });
      if (error || !data) {
        setTfaKind('danger');
        setTfaMsg(error?.message || 'No se pudo iniciar la configuración de 2FA.');
        return;
      }
      const qrRes = await fetch('/api/qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri: data.totpURI }),
      });
      const qrJson = (await qrRes.json()) as { dataUrl?: string; error?: string };
      const qrData = qrJson.dataUrl ?? '';
      setTfaSetupUri(data.totpURI);
      setTfaQrDataUrl(qrData);
      setTfaBackupCodes(data.backupCodes ?? []);
      setTfaPassword('');
      setTfaKind('ok');
      setTfaMsg('Escanea el código QR, guarda tus 10 códigos de respaldo y confirma con el código de 6 dígitos.');
    } catch (err) {
      setTfaKind('danger');
      setTfaMsg(err instanceof Error ? err.message : 'Error generando el código QR de 2FA.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleConfirmTwoFactor = async (event: React.FormEvent) => {
    event.preventDefault();
    setTfaMsg('');
    setTfaBusy(true);
    try {
      const { error } = await getBackendClient().auth.twoFactor.verifyTotp({
        code: tfaVerifyCode.trim(),
      });
      if (error) {
        setTfaKind('danger');
        setTfaMsg(error.message || 'El código de 6 dígitos no coincide.');
        return;
      }
      setTwoFactorEnabled(true);
      setTfaSetupUri('');
      setTfaQrDataUrl('');
      setTfaVerifyCode('');
      setTfaKind('ok');
      setTfaMsg('Verificación en 2 pasos (TOTP) activada correctamente. Conserva tus códigos de respaldo en un lugar seguro.');
    } catch (err) {
      setTfaKind('danger');
      setTfaMsg(err instanceof Error ? err.message : 'Error al confirmar 2FA.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleRegenerateBackupCodes = async () => {
    if (!tfaPassword) {
      setTfaKind('danger');
      setTfaMsg('Ingresa tu contraseña actual para generar nuevos códigos de respaldo.');
      return;
    }
    setTfaMsg('');
    setTfaBusy(true);
    try {
      const { data, error } = await getBackendClient().auth.twoFactor.generateBackupCodes({
        password: tfaPassword,
      });
      if (error || !data) {
        setTfaKind('danger');
        setTfaMsg(error?.message || 'No se pudieron regenerar los códigos.');
        return;
      }
      setTfaBackupCodes(data.backupCodes ?? []);
      setTfaPassword('');
      setCopiedCodes(false);
      setTfaKind('ok');
      setTfaMsg('Se generaron 10 nuevos códigos de respaldo. Los anteriores quedaron invalidados.');
    } catch (err) {
      setTfaKind('danger');
      setTfaMsg(err instanceof Error ? err.message : 'Error regenerando códigos de respaldo.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleDisableTwoFactor = async () => {
    if (!tfaPassword) {
      setTfaKind('danger');
      setTfaMsg('Ingresa tu contraseña actual para desactivar 2FA.');
      return;
    }
    setTfaMsg('');
    setTfaBusy(true);
    try {
      const { error } = await getBackendClient().auth.twoFactor.disable({
        password: tfaPassword,
      });
      if (error) {
        setTfaKind('danger');
        setTfaMsg(error.message || 'No se pudo desactivar 2FA.');
        return;
      }
      setTwoFactorEnabled(false);
      setTfaBackupCodes([]);
      setTfaPassword('');
      setTfaKind('ok');
      setTfaMsg('Verificación en 2 pasos desactivada.');
    } catch (err) {
      setTfaKind('danger');
      setTfaMsg(err instanceof Error ? err.message : 'Error al desactivar 2FA.');
    } finally {
      setTfaBusy(false);
    }
  };

  const handleCopyBackupCodes = async () => {
    try {
      await navigator.clipboard.writeText(tfaBackupCodes.join('\n'));
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2500);
    } catch {
      setTfaKind('danger');
      setTfaMsg('No se pudo copiar automáticamente. Copia los códigos manualmente.');
    }
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPwMsg('');

    if (newPassword.length < 12) {
      setPwKind('danger');
      setPwMsg('La nueva contraseña debe tener al menos 12 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwKind('danger');
      setPwMsg('La confirmación no coincide con la nueva contraseña.');
      return;
    }
    if (isPreview || !isAmplifyLive) {
      setPwKind('danger');
      setPwMsg('El cambio de contraseña solo funciona en el entorno conectado a AWS Amplify Gen 3.');
      return;
    }

    setPwBusy(true);
    try {
      const { error } = await getBackendClient().auth.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });
      if (error) {
        setPwKind('danger');
        setPwMsg(error.message || 'No se pudo cambiar la contraseña.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwKind('ok');
      setPwMsg(
        revokeOtherSessions
          ? 'Contraseña actualizada y sesiones en otros dispositivos cerradas.'
          : 'Contraseña actualizada correctamente.'
      );
    } catch (err) {
      setPwKind('danger');
      setPwMsg(err instanceof Error ? err.message : 'Error al actualizar la contraseña.');
    } finally {
      setPwBusy(false);
    }
  };

  const manualSecret = tfaSetupUri ? extractTotpSecret(tfaSetupUri) : '';

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="admin-panel">
        <form
          className="form-grid"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            try {
              await onSave(draft);
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="upload-box">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <strong style={{ fontSize: '0.94rem', display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <FileUp size={16} style={{ color: 'var(--accent)' }} />
                  CV en PDF opcional · Almacenado en Amazon S3
                </strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Ruta actual:{' '}
                  <code className="mono">
                    {draft.cvStoragePath || 'sin subir (botón de descarga oculto en el sitio público)'}
                  </code>
                </p>
              </div>
              <input type="file" accept="application/pdf" onChange={handleCvUpload} />
            </div>

            {uploadPct > 0 && uploadPct < 100 && (
              <div className="progress-bar">
                <div className="progress-fill" style={{ width: `${uploadPct}%` }} />
              </div>
            )}

            {cvFeedback && <span style={{ fontSize: '0.82rem', color: 'var(--accent)' }}>{cvFeedback}</span>}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {draft.cvStoragePath && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      const url = cvPreviewUrl || (await resolveAssetUrl(draft.cvStoragePath));
                      if (url) {
                        setCvPreviewUrl(url);
                        window.open(url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                  >
                    <ExternalLink size={14} />
                    Abrir PDF desde S3
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleRemoveCv} disabled={busy}>
                    <Trash2 size={14} />
                    Quitar CV
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Nombre completo</label>
              <input
                className="input"
                required
                value={draft.fullName}
                onChange={(e) => setDraft({ ...draft, fullName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Correo público</label>
              <input
                type="email"
                className="input mono"
                required
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Titular (ES)</label>
              <input
                className="input"
                required
                value={draft.headlineEs}
                onChange={(e) => setDraft({ ...draft, headlineEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Headline (EN)</label>
              <input
                className="input"
                required
                value={draft.headlineEn}
                onChange={(e) => setDraft({ ...draft, headlineEn: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Subtítulo Hero (ES)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.subheadlineEs}
                onChange={(e) => setDraft({ ...draft, subheadlineEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Hero Subheadline (EN)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.subheadlineEn}
                onChange={(e) => setDraft({ ...draft, subheadlineEn: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Biografía (ES)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 110 }}
                value={draft.bioEs}
                onChange={(e) => setDraft({ ...draft, bioEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Bio (EN)</label>
              <textarea
                className="textarea"
                style={{ minHeight: 110 }}
                value={draft.bioEn}
                onChange={(e) => setDraft({ ...draft, bioEn: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Rol actual (ES)</label>
              <input
                className="input"
                value={draft.currentRoleEs}
                onChange={(e) => setDraft({ ...draft, currentRoleEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Current Role (EN)</label>
              <input
                className="input"
                value={draft.currentRoleEn}
                onChange={(e) => setDraft({ ...draft, currentRoleEn: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>Disponibilidad (ES)</label>
              <input
                className="input"
                value={draft.availabilityEs}
                onChange={(e) => setDraft({ ...draft, availabilityEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Availability (EN)</label>
              <input
                className="input"
                value={draft.availabilityEn}
                onChange={(e) => setDraft({ ...draft, availabilityEn: e.target.value })}
              />
            </div>
          </div>

          <div className="form-row-2">
            <div className="field">
              <label>GitHub URL</label>
              <input
                className="input mono"
                value={draft.githubUrl}
                onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
              />
            </div>
            <div className="field">
              <label>LinkedIn URL</label>
              <input
                className="input mono"
                value={draft.linkedinUrl}
                onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
              />
            </div>
          </div>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              <Save size={14} />
              Guardar perfil
            </button>
          </div>
        </form>
      </div>

      {/* Security Panel A: Two-Factor Authentication (TOTP) */}
      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
            <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
              Verificación en 2 pasos (2FA · TOTP)
            </h2>
          </div>
          <span className={`status-badge ${twoFactorEnabled ? 'live' : 'preview'}`}>
            {twoFactorEnabled ? '2FA ACTIVO' : '2FA INACTIVO'}
          </span>
        </div>

        <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
          Protege tu consola administrativa con códigos temporales de 6 dígitos (Google Authenticator,
          Authy o 1Password) y códigos de respaldo cifrados. El código QR se genera localmente en tu
          navegador.
        </p>

        {tfaMsg && (
          <div className={`alert ${tfaKind === 'danger' ? 'alert-danger' : 'alert-ok'}`}>{tfaMsg}</div>
        )}

        {tfaQrDataUrl && !twoFactorEnabled && (
          <div className="qr-preview-box">
            <div className="qr-preview-media">
              <img src={tfaQrDataUrl} alt="Código QR para configurar app autenticadora 2FA" width={200} height={200} />
            </div>
            <div style={{ display: 'grid', gap: 12 }}>
              {manualSecret && (
                <div style={{ display: 'grid', gap: 4 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    Clave manual (si no puedes escanear el QR):
                  </span>
                  <code
                    className="mono"
                    style={{
                      background: 'var(--surface-inset)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-sm)',
                      padding: '8px 10px',
                      fontSize: '0.82rem',
                      wordBreak: 'break-all',
                    }}
                  >
                    {manualSecret}
                  </code>
                </div>
              )}

              <form onSubmit={handleConfirmTwoFactor} className="form-grid" style={{ maxWidth: 320 }}>
                <div className="field">
                  <label htmlFor="tfa-confirm-code">Código de 6 dígitos</label>
                  <input
                    id="tfa-confirm-code"
                    type="text"
                    className="input mono"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={tfaVerifyCode}
                    onChange={(e) => setTfaVerifyCode(e.target.value)}
                    placeholder="123456"
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={tfaBusy}>
                  <ShieldCheck size={14} />
                  {tfaBusy ? 'Verificando...' : 'Confirmar y activar 2FA'}
                </button>
              </form>
            </div>
          </div>
        )}

        {tfaBackupCodes.length > 0 && (
          <div style={{ display: 'grid', gap: 10 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: '0.88rem' }}>
                Códigos de respaldo (guárdalos en un lugar seguro; se muestran solo una vez):
              </strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyBackupCodes}>
                {copiedCodes ? <Check size={14} /> : <Copy size={14} />}
                {copiedCodes ? 'Copiados' : 'Copiar códigos'}
              </button>
            </div>
            <div className="backup-codes-grid mono">
              {tfaBackupCodes.map((code) => (
                <span key={code} className="backup-code-item">
                  {code}
                </span>
              ))}
            </div>
          </div>
        )}

        {!twoFactorEnabled && !tfaQrDataUrl && (
          <form onSubmit={handleStartTwoFactor} className="form-grid" style={{ maxWidth: 420 }}>
            <div className="field">
              <label htmlFor="tfa-enable-password">Confirma tu contraseña actual</label>
              <input
                id="tfa-enable-password"
                type="password"
                className="input"
                required
                autoComplete="current-password"
                value={tfaPassword}
                onChange={(e) => setTfaPassword(e.target.value)}
              />
            </div>
            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={tfaBusy}>
                <ShieldCheck size={14} />
                {tfaBusy ? 'Preparando QR...' : 'Configurar 2FA (TOTP)'}
              </button>
            </div>
          </form>
        )}

        {twoFactorEnabled && (
          <div className="form-grid" style={{ maxWidth: 460 }}>
            <div className="field">
              <label htmlFor="tfa-manage-password">Contraseña actual (para gestionar 2FA)</label>
              <input
                id="tfa-manage-password"
                type="password"
                className="input"
                autoComplete="current-password"
                value={tfaPassword}
                onChange={(e) => setTfaPassword(e.target.value)}
                placeholder="Requerida para regenerar códigos o desactivar"
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleRegenerateBackupCodes}
                disabled={tfaBusy}
              >
                <KeyRound size={14} />
                Regenerar códigos de respaldo
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleDisableTwoFactor}
                disabled={tfaBusy}
              >
                <ShieldOff size={14} />
                Desactivar 2FA
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Security Panel B: Change Password */}
      <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={18} style={{ color: 'var(--accent)' }} />
          <h2 style={{ margin: 0, fontSize: '1.08rem' }}>
            Seguridad de cuenta · Cambiar contraseña
          </h2>
        </div>

        {pwMsg && (
          <div className={`alert ${pwKind === 'danger' ? 'alert-danger' : 'alert-ok'}`}>{pwMsg}</div>
        )}

        <form onSubmit={handleChangePassword} className="form-grid">
          <div className="field" style={{ maxWidth: 420 }}>
            <label htmlFor="sec-current-password">Contraseña actual</label>
            <input
              id="sec-current-password"
              type="password"
              className="input"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>

          <div className="form-row-2">
            <div className="field">
              <label htmlFor="sec-new-password">Nueva contraseña (mínimo 12 caracteres)</label>
              <input
                id="sec-new-password"
                type="password"
                className="input"
                required
                minLength={12}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="sec-confirm-password">Confirmar nueva contraseña</label>
              <input
                id="sec-confirm-password"
                type="password"
                className="input"
                required
                minLength={12}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.88rem',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
            />
            Cerrar sesión en otros dispositivos
          </label>

          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={pwBusy}>
              <KeyRound size={14} />
              {pwBusy ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
