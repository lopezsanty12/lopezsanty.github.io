'use client';

import { useState } from 'react';
import { ExternalLink, FileUp, Save, Trash2 } from 'lucide-react';
import { removePortfolioAsset, resolveAssetUrl, uploadPortfolioAsset } from '@/lib/amplify-client';
import type { SiteProfileData } from '@/lib/types';

interface ProfileTabProps {
  profile: SiteProfileData;
  isStorageLive: boolean;
  isPreview: boolean;
  onSave: (profile: SiteProfileData) => Promise<void>;
}

export default function ProfileTab({ profile, isStorageLive, isPreview, onSave }: ProfileTabProps) {
  const [draft, setDraft] = useState<SiteProfileData>(profile);
  const [uploadPct, setUploadPct] = useState(0);
  const [cvFeedback, setCvFeedback] = useState('');
  const [cvPreviewUrl, setCvPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setCvFeedback('Selecciona un archivo PDF válido.');
      return;
    }

    if (isPreview || !isStorageLive) {
      setCvFeedback('S3 estará disponible cuando despliegues Amplify Gen 2 (npx ampx sandbox o Amplify Console).');
      return;
    }

    const path = 'public/cv/cv-santiago-lopez.pdf';
    setBusy(true);
    setCvFeedback('Subiendo CV PDF a Amazon S3...');
    try {
      const savedPath = await uploadPortfolioAsset(path, file, 'application/pdf', (pct) => setUploadPct(pct));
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
      setCvFeedback('Referencia de CV eliminada. El botón público solicitará el CV por formulario.');
    } finally {
      setBusy(false);
    }
  };

  return (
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
                CV en PDF privado en repositorio · Servido desde S3
              </strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Ruta actual: <code className="mono">{draft.cvStoragePath || 'sin subir aún (usa fallback de solicitud)'}</code>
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
  );
}
