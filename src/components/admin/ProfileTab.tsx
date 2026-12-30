'use client';

import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileUp,
  ImagePlus,
  KeyRound,
  Save,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserCircle,
} from 'lucide-react';
import {
  getBackendClient,
  isS3StoragePath,
  removePortfolioAsset,
  resolveAssetUrl,
  uploadPortfolioAsset,
} from '@/lib/backend-client';
import {
  MAX_UPLOAD_BYTES,
  evaluatePasswordStrength,
  sanitizeAssetUrl,
  sanitizeHttpUrl,
} from '@/lib/security';
import type { SiteProfileData } from '@/lib/types';

interface ProfileTabProps {
  profile: SiteProfileData;
  isAmplifyLive: boolean;
  isStorageLive: boolean;
  isLeadNotifyLive: boolean;
  isPreview: boolean;
  onTwoFactorChange?: (enabled: boolean) => void;
  onSave: (profile: SiteProfileData) => Promise<void>;
}

const ALLOWED_AVATAR_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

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
  isLeadNotifyLive,
  isPreview,
  onTwoFactorChange,
  onSave,
}: ProfileTabProps) {
  const [subTab, setSubTab] = useState<'profile' | 'security'>('profile');
  const [draft, setDraft] = useState<SiteProfileData>(profile);
  const [uploadPct, setUploadPct] = useState(0);
  const [cvFeedback, setCvFeedback] = useState('');
  const [cvPreviewUrl, setCvPreviewUrl] = useState('');
  const [avatarPct, setAvatarPct] = useState(0);
  const [avatarFeedback, setAvatarFeedback] = useState('');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState(
    isS3StoragePath(profile.avatarStoragePath)
      ? ''
      : sanitizeAssetUrl(profile.avatarStoragePath) || '/assets/profile.png'
  );
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // Two-factor (TOTP) state
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [tfaPassword, setTfaPassword] = useState('');
  const [showTfaPassword, setShowTfaPassword] = useState(false);
  const [tfaSetupUri, setTfaSetupUri] = useState('');
  const [tfaQrDataUrl, setTfaQrDataUrl] = useState('');
  const [tfaBackupCodes, setTfaBackupCodes] = useState<string[]>([]);
  const [tfaVerifyCode, setTfaVerifyCode] = useState('');
  const [tfaBusy, setTfaBusy] = useState(false);
  const [tfaMsg, setTfaMsg] = useState('');
  const [tfaKind, setTfaKind] = useState<'ok' | 'danger'>('ok');
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwKind, setPwKind] = useState<'ok' | 'danger'>('ok');

  const pwStrength = evaluatePasswordStrength(newPassword);

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  useEffect(() => {
    if (!isS3StoragePath(profile.avatarStoragePath)) {
      setAvatarPreviewUrl(sanitizeAssetUrl(profile.avatarStoragePath) || '/assets/profile.png');
      return;
    }

    let active = true;
    void resolveAssetUrl(profile.avatarStoragePath).then((url) => {
      if (active && url) {
        const safe = sanitizeAssetUrl(url);
        if (safe) setAvatarPreviewUrl(safe);
      }
    });

    return () => {
      active = false;
    };
  }, [profile.avatarStoragePath]);

  useEffect(() => {
    if (isPreview || !isAmplifyLive) {
      return;
    }

    let active = true;
    async function loadSecurityState() {
      try {
        const { data } = await getBackendClient().auth.getSession();
        if (active && data.session?.user) {
          const enabled = Boolean(data.session.user.twoFactorEnabled);
          setTwoFactorEnabled(enabled);
          onTwoFactorChange?.(enabled);
        }
      } catch {
        // Ignore transient session lookup error.
      }
    }

    void loadSecurityState();
    return () => {
      active = false;
    };
  }, [isAmplifyLive, isPreview, onTwoFactorChange]);

  const handleCvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setCvFeedback('Selecciona un archivo PDF válido.');
      input.value = '';
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setCvFeedback('El archivo PDF debe ser mayor a 0 bytes y menor a 6 MB.');
      input.value = '';
      return;
    }

    if (isPreview || !isStorageLive) {
      setCvFeedback(
        'S3 se activa al conectar un bucket en Amplify Console → Integrations → Amazon S3 (BUCKET_NAME).'
      );
      input.value = '';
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
      input.value = '';
      setBusy(false);
    }
  };

  const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setAvatarFeedback(
        'Formato inválido. Usa únicamente JPG, PNG o WebP (SVG bloqueado por seguridad).'
      );
      input.value = '';
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setAvatarFeedback('La imagen debe ser mayor a 0 bytes y menor a 6 MB.');
      input.value = '';
      return;
    }

    if (isPreview || !isStorageLive) {
      setAvatarFeedback(
        'S3 se activa al conectar un bucket en Amplify Console → Integrations → Amazon S3 (BUCKET_NAME).'
      );
      input.value = '';
      return;
    }

    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const ext = extMap[file.type] ?? 'jpg';
    const path = `public/media/avatar/${Date.now()}-profile.${ext}`;

    setBusy(true);
    setAvatarFeedback('Subiendo foto de perfil a Amazon S3...');
    try {
      const savedPath = await uploadPortfolioAsset(path, file, file.type, (pct) =>
        setAvatarPct(pct)
      );
      const updated: SiteProfileData = { ...draft, avatarStoragePath: savedPath };
      setDraft(updated);
      await onSave(updated);
      const url = await resolveAssetUrl(savedPath);
      if (url) setAvatarPreviewUrl(sanitizeAssetUrl(url) || '/assets/profile.png');
      setAvatarFeedback('Foto de perfil actualizada en S3 y publicada.');
    } catch (error) {
      setAvatarFeedback(error instanceof Error ? error.message : 'Error al subir foto a S3.');
    } finally {
      input.value = '';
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
      setTfaMsg(
        'La configuración 2FA está disponible únicamente en el entorno conectado a AWS Amplify Gen 3.'
      );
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

      // Generate the QR strictly in the browser so the TOTP secret never leaves this device.
      const QRCode = (await import('qrcode')).default;
      const qrData = await QRCode.toDataURL(data.totpURI, {
        width: 220,
        margin: 2,
        color: { dark: '#10182C', light: '#FFFFFF' },
      });

      setTfaSetupUri(data.totpURI);
      setTfaQrDataUrl(qrData);
      setTfaBackupCodes(data.backupCodes ?? []);
      setTfaPassword('');
      setShowTfaPassword(false);
      setTfaKind('ok');
      setTfaMsg(
        'Escanea el código QR, guarda tus 10 códigos de respaldo y confirma con el código de 6 dígitos.'
      );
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
      onTwoFactorChange?.(true);
      setTfaSetupUri('');
      setTfaQrDataUrl('');
      setTfaVerifyCode('');
      setTfaKind('ok');
      setTfaMsg(
        'Verificación en 2 pasos (TOTP) activada correctamente. Conserva tus códigos de respaldo en un lugar seguro.'
      );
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
      setShowTfaPassword(false);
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
      onTwoFactorChange?.(false);
      setTfaBackupCodes([]);
      setTfaPassword('');
      setShowTfaPassword(false);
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

  const handleCopySecret = async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2500);
    } catch {
      setCopiedSecret(false);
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
      setPwMsg(
        'El cambio de contraseña solo funciona en el entorno conectado a AWS Amplify Gen 3.'
      );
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
      setShowCurrentPw(false);
      setShowNewPw(false);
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
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="admin-subtabs" role="tablist" aria-label="Secciones de perfil y seguridad">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'profile'}
          className={`admin-subtab-btn ${subTab === 'profile' ? 'active' : ''}`}
          onClick={() => setSubTab('profile')}
        >
          <UserCircle size={16} />
          Perfil y CV
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'security'}
          className={`admin-subtab-btn ${subTab === 'security' ? 'active' : ''}`}
          onClick={() => setSubTab('security')}
        >
          <ShieldCheck size={16} />
          Seguridad y 2FA
        </button>
      </div>

      {subTab === 'profile' ? (
        <div className="admin-panel">
          <form
            className="form-grid"
            onSubmit={async (event) => {
              event.preventDefault();
              setFormError('');
              const githubUrl = draft.githubUrl.trim();
              const linkedinUrl = draft.linkedinUrl.trim();
              if (githubUrl && !sanitizeHttpUrl(githubUrl)) {
                setFormError('GitHub URL inválida. Debe iniciar con https:// o http://.');
                return;
              }
              if (linkedinUrl && !sanitizeHttpUrl(linkedinUrl)) {
                setFormError('LinkedIn URL inválida. Debe iniciar con https:// o http://.');
                return;
              }
              setBusy(true);
              try {
                await onSave({
                  ...draft,
                  githubUrl: githubUrl ? sanitizeHttpUrl(githubUrl) : '',
                  linkedinUrl: linkedinUrl ? sanitizeHttpUrl(linkedinUrl) : '',
                });
              } finally {
                setBusy(false);
              }
            }}
          >
            {formError && <div className="alert alert-danger">{formError}</div>}

            <div className="upload-box">
              <div className="avatar-upload-row">
                {avatarPreviewUrl ? (
                  <img
                    src={avatarPreviewUrl}
                    alt={draft.fullName}
                    className="avatar-upload-thumb"
                    width={72}
                    height={72}
                  />
                ) : (
                  <div className="avatar-upload-thumb" aria-hidden="true" />
                )}
                <div style={{ display: 'grid', gap: 6, flex: 1, minWidth: 200 }}>
                  <strong
                    style={{
                      fontSize: '0.94rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                    }}
                  >
                    <ImagePlus size={16} style={{ color: 'var(--accent)' }} />
                    Foto de perfil (Avatar) · JPG/PNG/WebP · máx. 6 MB
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Ruta actual:{' '}
                    <code className="mono" style={{ wordBreak: 'break-all' }}>
                      {draft.avatarStoragePath || '/assets/profile.png'}
                    </code>
                  </p>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarUpload}
                  />
                </div>
              </div>
              {avatarPct > 0 && avatarPct < 100 && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${avatarPct}%` }} />
                </div>
              )}
              {avatarFeedback && (
                <span style={{ fontSize: '0.82rem', color: 'var(--accent)' }}>
                  {avatarFeedback}
                </span>
              )}
            </div>

            <div className="upload-box">
              <div style={{ display: 'grid', gap: 8 }}>
                <strong
                  style={{
                    fontSize: '0.94rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                  }}
                >
                  <FileUp size={16} style={{ color: 'var(--accent)' }} />
                  CV en PDF opcional · Amazon S3 (máx. 6 MB)
                </strong>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Ruta actual:{' '}
                  <code className="mono" style={{ wordBreak: 'break-all' }}>
                    {draft.cvStoragePath || 'sin subir (descarga oculta en el sitio público)'}
                  </code>
                </p>
                <input type="file" accept="application/pdf" onChange={handleCvUpload} />
              </div>

              {uploadPct > 0 && uploadPct < 100 && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${uploadPct}%` }} />
                </div>
              )}

              {cvFeedback && (
                <span style={{ fontSize: '0.82rem', color: 'var(--accent)' }}>{cvFeedback}</span>
              )}

              {draft.cvStoragePath && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={async () => {
                      const url = cvPreviewUrl || (await resolveAssetUrl(draft.cvStoragePath));
                      const safeUrl = sanitizeHttpUrl(url);
                      if (safeUrl) {
                        setCvPreviewUrl(safeUrl);
                        window.open(safeUrl, '_blank', 'noopener,noreferrer');
                      }
                    }}
                  >
                    <ExternalLink size={14} />
                    Abrir PDF desde S3
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleRemoveCv}
                    disabled={busy}
                  >
                    <Trash2 size={14} />
                    Quitar CV
                  </button>
                </div>
              )}
            </div>

            <section className="admin-section-card">
              <h3 className="admin-section-title">Identidad pública</h3>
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
                  <label>GitHub URL (https://)</label>
                  <input
                    className="input mono"
                    value={draft.githubUrl}
                    onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>LinkedIn URL (https://)</label>
                  <input
                    className="input mono"
                    value={draft.linkedinUrl}
                    onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                  />
                </div>
              </div>
            </section>

            <section className="admin-section-card">
              <h3 className="admin-section-title">Contenido · Español</h3>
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
                <label>Subtítulo Hero (ES)</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 84 }}
                  value={draft.subheadlineEs}
                  onChange={(e) => setDraft({ ...draft, subheadlineEs: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Biografía (ES)</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 110 }}
                  value={draft.bioEs}
                  onChange={(e) => setDraft({ ...draft, bioEs: e.target.value })}
                />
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
                  <label>Disponibilidad (ES)</label>
                  <input
                    className="input"
                    value={draft.availabilityEs}
                    onChange={(e) => setDraft({ ...draft, availabilityEs: e.target.value })}
                  />
                </div>
              </div>
            </section>

            <section className="admin-section-card">
              <h3 className="admin-section-title">Content · English</h3>
              <div className="field">
                <label>Headline (EN)</label>
                <input
                  className="input"
                  required
                  value={draft.headlineEn}
                  onChange={(e) => setDraft({ ...draft, headlineEn: e.target.value })}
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
              <div className="field">
                <label>Bio (EN)</label>
                <textarea
                  className="textarea"
                  style={{ minHeight: 110 }}
                  value={draft.bioEn}
                  onChange={(e) => setDraft({ ...draft, bioEn: e.target.value })}
                />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Current Role (EN)</label>
                  <input
                    className="input"
                    value={draft.currentRoleEn}
                    onChange={(e) => setDraft({ ...draft, currentRoleEn: e.target.value })}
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
            </section>

            <div className="admin-sticky-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                <Save size={15} />
                Guardar perfil
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          {/* Security Posture Summary */}
          <div className="admin-panel" style={{ display: 'grid', gap: 14 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <h2 style={{ margin: 0, fontSize: '1.06rem' }}>Resumen de postura de seguridad</h2>
              <span className={`status-badge ${twoFactorEnabled ? 'live' : 'preview'}`}>
                {twoFactorEnabled ? 'PROTECCIÓN ALTA' : '2FA RECOMENDADO'}
              </span>
            </div>
            <div className="sec-posture-grid">
              <div className={`sec-posture-item ${twoFactorEnabled ? 'ok' : 'warn'}`}>
                <strong>{twoFactorEnabled ? '2FA TOTP Activo' : '2FA TOTP Pendiente'}</strong>
                <span>Segundo factor en app autenticadora</span>
              </div>
              <div className="sec-posture-item ok">
                <strong>Registro bloqueado</strong>
                <span>disableSignUp: true en Amplify</span>
              </div>
              <div className="sec-posture-item ok">
                <strong>Bloqueo por inactividad</strong>
                <span>Cierre automático a los 30 min</span>
              </div>
              <div className="sec-posture-item ok">
                <strong>QR 100% local</strong>
                <span>El secreto TOTP no sale del navegador</span>
              </div>
              <div className="sec-posture-item ok">
                <strong>security.txt (RFC 9116)</strong>
                <span>/.well-known/security.txt activo</span>
              </div>
              <div className={`sec-posture-item ${isLeadNotifyLive ? 'ok' : 'warn'}`}>
                <strong>
                  {isLeadNotifyLive ? 'Alertas de leads activas' : 'Alertas opcionales'}
                </strong>
                <span>
                  {isLeadNotifyLive
                    ? 'Telegram / Webhook HTTPS verificado'
                    : 'Configura NOTIFY_TELEGRAM_* o NOTIFY_WEBHOOK_URL'}
                </span>
              </div>
            </div>
          </div>

          {/* Security Panel A: Two-Factor Authentication (TOTP) */}
          <div className="admin-panel" style={{ display: 'grid', gap: 16 }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} style={{ color: 'var(--accent)' }} />
                <h2 style={{ margin: 0, fontSize: '1.06rem' }}>
                  Verificación en 2 pasos (2FA · TOTP)
                </h2>
              </div>
              <span className={`status-badge ${twoFactorEnabled ? 'live' : 'preview'}`}>
                {twoFactorEnabled ? '2FA ACTIVO' : '2FA INACTIVO'}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Protege tu consola administrativa con códigos temporales de 6 dígitos (Google
              Authenticator, Authy o 1Password) y códigos de respaldo cifrados. El código QR se
              genera localmente en tu dispositivo.
            </p>

            {tfaMsg && (
              <div className={`alert ${tfaKind === 'danger' ? 'alert-danger' : 'alert-ok'}`}>
                {tfaMsg}
              </div>
            )}

            {tfaQrDataUrl && !twoFactorEnabled && (
              <div className="qr-preview-box">
                <div className="qr-preview-media">
                  <img
                    src={tfaQrDataUrl}
                    alt="Código QR para configurar app autenticadora 2FA"
                    width={200}
                    height={200}
                  />
                </div>
                <div style={{ display: 'grid', gap: 12 }}>
                  {manualSecret && (
                    <div style={{ display: 'grid', gap: 6 }}>
                      <span
                        style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}
                      >
                        Clave manual (si no puedes escanear el QR):
                      </span>
                      <div
                        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
                      >
                        <code
                          className="mono"
                          style={{
                            background: 'var(--surface)',
                            border: '1px solid var(--border-strong)',
                            borderRadius: 'var(--radius-sm)',
                            padding: '8px 10px',
                            fontSize: '0.82rem',
                            wordBreak: 'break-all',
                            flex: 1,
                          }}
                        >
                          {manualSecret}
                        </code>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => void handleCopySecret(manualSecret)}
                        >
                          {copiedSecret ? <Check size={14} /> : <Copy size={14} />}
                          {copiedSecret ? 'Copiada' : 'Copiar'}
                        </button>
                      </div>
                    </div>
                  )}

                  <form
                    onSubmit={handleConfirmTwoFactor}
                    className="form-grid"
                    style={{ maxWidth: 320 }}
                  >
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
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: '0.88rem' }}>
                    Códigos de respaldo (guárdalos en un lugar seguro; se muestran solo una vez):
                  </strong>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleCopyBackupCodes}
                  >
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
                  <div className="input-password-wrap">
                    <input
                      id="tfa-enable-password"
                      type={showTfaPassword ? 'text' : 'password'}
                      className="input"
                      required
                      autoComplete="current-password"
                      value={tfaPassword}
                      onChange={(e) => setTfaPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-eye-btn"
                      onClick={() => setShowTfaPassword((prev) => !prev)}
                      aria-label={showTfaPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showTfaPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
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
                  <label htmlFor="tfa-manage-password">
                    Contraseña actual (para gestionar 2FA)
                  </label>
                  <div className="input-password-wrap">
                    <input
                      id="tfa-manage-password"
                      type={showTfaPassword ? 'text' : 'password'}
                      className="input"
                      autoComplete="current-password"
                      value={tfaPassword}
                      onChange={(e) => setTfaPassword(e.target.value)}
                      placeholder="Requerida para regenerar códigos o desactivar"
                    />
                    <button
                      type="button"
                      className="input-eye-btn"
                      onClick={() => setShowTfaPassword((prev) => !prev)}
                      aria-label={showTfaPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showTfaPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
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
              <h2 style={{ margin: 0, fontSize: '1.06rem' }}>
                Seguridad de cuenta · Cambiar contraseña
              </h2>
            </div>

            {pwMsg && (
              <div className={`alert ${pwKind === 'danger' ? 'alert-danger' : 'alert-ok'}`}>
                {pwMsg}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="form-grid">
              <div className="field" style={{ maxWidth: 420 }}>
                <label htmlFor="sec-current-password">Contraseña actual</label>
                <div className="input-password-wrap">
                  <input
                    id="sec-current-password"
                    type={showCurrentPw ? 'text' : 'password'}
                    className="input"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="input-eye-btn"
                    onClick={() => setShowCurrentPw((prev) => !prev)}
                    aria-label={showCurrentPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  >
                    {showCurrentPw ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="sec-new-password">Nueva contraseña (mín. 12 caracteres)</label>
                  <div className="input-password-wrap">
                    <input
                      id="sec-new-password"
                      type={showNewPw ? 'text' : 'password'}
                      className="input"
                      required
                      minLength={12}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="input-eye-btn"
                      onClick={() => setShowNewPw((prev) => !prev)}
                      aria-label={showNewPw ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {showNewPw ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="sec-confirm-password">Confirmar nueva contraseña</label>
                  <input
                    id="sec-confirm-password"
                    type={showNewPw ? 'text' : 'password'}
                    className="input"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>

              <div className="pw-strength-wrap" aria-live="polite">
                <div className="pw-strength-header">
                  <span>Fortaleza de contraseña</span>
                  <strong>{pwStrength.label}</strong>
                </div>
                <div className="pw-strength-bar">
                  {[1, 2, 3, 4].map((seg) => (
                    <span
                      key={seg}
                      className={`pw-strength-seg ${
                        pwStrength.score >= seg ? `s${pwStrength.score}` : ''
                      }`}
                    />
                  ))}
                </div>
                <div className="pw-checks-grid">
                  <span className={`pw-check-item ${pwStrength.checks.length12 ? 'ok' : ''}`}>
                    <Check size={13} />
                    Mínimo 12 caracteres
                  </span>
                  <span className={`pw-check-item ${pwStrength.checks.upperLower ? 'ok' : ''}`}>
                    <Check size={13} />
                    Mayúsculas y minúsculas
                  </span>
                  <span className={`pw-check-item ${pwStrength.checks.digit ? 'ok' : ''}`}>
                    <Check size={13} />
                    Al menos un número
                  </span>
                  <span className={`pw-check-item ${pwStrength.checks.symbol ? 'ok' : ''}`}>
                    <Check size={13} />
                    Al menos un símbolo
                  </span>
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
      )}
    </div>
  );
}
