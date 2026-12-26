'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { uploadPortfolioAsset } from '@/lib/backend-client';
import { MAX_UPLOAD_BYTES, sanitizeHttpUrl } from '@/lib/security';
import type { ProjectCategory, ProjectData } from '@/lib/types';

interface ProjectsTabProps {
  projects: ProjectData[];
  isStorageLive: boolean;
  isPreview: boolean;
  onReorder?: (index: number, direction: 'up' | 'down') => Promise<void>;
  onSave: (project: ProjectData) => Promise<void>;
  onDelete: (project: ProjectData) => Promise<void>;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function emptyProject(sortOrder: number): ProjectData {
  return {
    slug: '',
    sortOrder,
    category: 'DATA_AI',
    year: String(new Date().getFullYear()),
    titleEs: '',
    titleEn: '',
    summaryEs: '',
    summaryEn: '',
    challengeEs: '',
    challengeEn: '',
    architectureEs: '',
    architectureEn: '',
    impactEs: '',
    impactEn: '',
    tags: [],
    coverImagePath: '/assets/project-web-infra.jpg',
    repoUrl: '',
    liveUrl: '',
    featured: false,
    published: true,
  };
}

export default function ProjectsTab({
  projects,
  isStorageLive,
  isPreview,
  onReorder,
  onSave,
  onDelete,
}: ProjectsTabProps) {
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [selectedKey, setSelectedKey] = useState<string>(
    projects[0]?.id ?? projects[0]?.slug ?? 'new'
  );
  const [draft, setDraft] = useState<ProjectData>(projects[0] ?? emptyProject(projects.length + 1));
  const [tagsText, setTagsText] = useState<string>((projects[0]?.tags ?? []).join(', '));
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [uploadMsg, setUploadMsg] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  // Sync draft when live PostgreSQL records arrive after mount.
  useEffect(() => {
    if (selectedKey === 'new' || projects.length === 0) return;
    const match = projects.find((item) => (item.id ?? item.slug) === selectedKey);
    if (!match) {
      const first = projects[0];
      setSelectedKey(first.id ?? first.slug);
      setDraft(first);
      setTagsText(first.tags.join(', '));
      setConfirmDelete(false);
    }
  }, [projects, selectedKey]);

  const selectProject = (project: ProjectData) => {
    setSelectedKey(project.id ?? project.slug);
    setDraft(project);
    setTagsText(project.tags.join(', '));
    setUploadMsg('');
    setFormError('');
    setUploadPct(0);
    setConfirmDelete(false);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCreateNew = () => {
    const fresh = emptyProject(projects.length + 1);
    setSelectedKey('new');
    setDraft(fresh);
    setTagsText('');
    setUploadMsg('');
    setFormError('');
    setUploadPct(0);
    setConfirmDelete(false);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setUploadMsg(
        'Formato inválido. Usa únicamente JPG, PNG o WebP (SVG bloqueado por seguridad).'
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      setUploadMsg('La imagen debe ser mayor a 0 bytes y menor a 6 MB.');
      return;
    }

    if (isPreview || !isStorageLive) {
      setUploadMsg(
        'S3 se activa al conectar un bucket en Amplify Console → Integrations → Amazon S3 (BUCKET_NAME). Mientras tanto puedes usar una ruta local o URL.'
      );
      return;
    }

    const safeSlug = (draft.slug || 'project').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const ext = extMap[file.type] ?? 'jpg';
    const path = `public/media/projects/${Date.now()}-${safeSlug}.${ext}`;

    setBusy(true);
    setUploadMsg('Subiendo imagen a Amazon S3...');
    try {
      const savedPath = await uploadPortfolioAsset(path, file, file.type, (pct) =>
        setUploadPct(pct)
      );
      setDraft((prev) => ({ ...prev, coverImagePath: savedPath }));
      setUploadMsg(`Portada subida a S3: ${savedPath}`);
    } catch (error) {
      setUploadMsg(error instanceof Error ? error.message : 'Error al subir archivo a S3.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError('');

    const repoUrl = draft.repoUrl.trim();
    const liveUrl = draft.liveUrl.trim();
    if (repoUrl && !sanitizeHttpUrl(repoUrl)) {
      setFormError('Repo URL inválida. Debe iniciar con https:// o http://.');
      return;
    }
    if (liveUrl && !sanitizeHttpUrl(liveUrl)) {
      setFormError('Live URL inválida. Debe iniciar con https:// o http://.');
      return;
    }

    setBusy(true);
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const slug =
        draft.slug.trim() ||
        draft.titleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      await onSave({
        ...draft,
        slug,
        tags,
        repoUrl: repoUrl ? sanitizeHttpUrl(repoUrl) : '',
        liveUrl: liveUrl ? sanitizeHttpUrl(liveUrl) : '',
      });
      setUploadMsg('Proyecto guardado.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-split" data-mobile-view={mobileView}>
      <div className="admin-panel admin-list-pane" style={{ display: 'grid', gap: 14 }}>
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
        >
          <strong style={{ fontSize: '0.96rem' }}>Proyectos ({projects.length})</strong>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleCreateNew}>
            <Plus size={15} />
            Nuevo
          </button>
        </div>

        <div className="admin-list">
          {projects.map((item, idx) => {
            const key = item.id ?? item.slug;
            return (
              <div key={key} className="admin-reorder-row">
                <button
                  type="button"
                  className={`admin-list-item ${selectedKey === key ? 'selected' : ''}`}
                  onClick={() => selectProject(item)}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      alignItems: 'center',
                    }}
                  >
                    <strong style={{ fontSize: '0.92rem' }}>{item.titleEs || item.titleEn}</strong>
                    <span className={`status-badge ${item.published ? 'live' : 'neutral'}`}>
                      {item.published ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <span
                    className="mono"
                    style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                  >
                    {item.category} · {item.year}
                  </span>
                </button>
                {onReorder && (
                  <div className="admin-reorder-group">
                    <button
                      type="button"
                      className="admin-reorder-btn"
                      disabled={busy || idx === 0}
                      aria-label={`Subir ${item.titleEs || item.titleEn}`}
                      onClick={() => void onReorder(idx, 'up')}
                    >
                      <ArrowUp size={15} />
                    </button>
                    <button
                      type="button"
                      className="admin-reorder-btn"
                      disabled={busy || idx === projects.length - 1}
                      aria-label={`Bajar ${item.titleEs || item.titleEn}`}
                      onClick={() => void onReorder(idx, 'down')}
                    >
                      <ArrowDown size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="admin-panel admin-detail-pane">
        <div className="mobile-back-bar">
          <button type="button" className="text-link-btn" onClick={() => setMobileView('list')}>
            <ChevronLeft size={18} />
            Proyectos
          </button>
          <span className="mobile-back-title">
            {selectedKey === 'new' ? 'Nuevo proyecto' : draft.titleEs || draft.slug}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          {formError && <div className="alert alert-danger">{formError}</div>}

          <section className="admin-section-card">
            <h3 className="admin-section-title">Datos clave</h3>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="proj-slug">Slug</label>
                <input
                  id="proj-slug"
                  className="input mono"
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                  placeholder="rsh-data-streaming-platform"
                />
              </div>
              <div className="field">
                <label htmlFor="proj-year">Año</label>
                <input
                  id="proj-year"
                  className="input mono"
                  required
                  value={draft.year}
                  onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="proj-cat">Categoría</label>
                <select
                  id="proj-cat"
                  className="select"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft({ ...draft, category: e.target.value as ProjectCategory })
                  }
                >
                  <option value="DATA_AI">DATA_AI</option>
                  <option value="CLOUD_DEVOPS">CLOUD_DEVOPS</option>
                  <option value="FULLSTACK">FULLSTACK</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="proj-order">Orden</label>
                <input
                  id="proj-order"
                  type="number"
                  className="input"
                  value={draft.sortOrder}
                  onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) || 1 })}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="proj-tags">Tags (separados por coma)</label>
              <input
                id="proj-tags"
                className="input mono"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Python, FastAPI, AWS, Kafka"
              />
            </div>
          </section>

          <section className="admin-section-card">
            <h3 className="admin-section-title">Contenido · Español</h3>
            <div className="field">
              <label htmlFor="proj-title-es">Título (ES)</label>
              <input
                id="proj-title-es"
                className="input"
                required
                value={draft.titleEs}
                onChange={(e) => setDraft({ ...draft, titleEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-sum-es">Resumen (ES)</label>
              <textarea
                id="proj-sum-es"
                className="textarea"
                style={{ minHeight: 84 }}
                required
                value={draft.summaryEs}
                onChange={(e) => setDraft({ ...draft, summaryEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-chal-es">Reto (ES)</label>
              <textarea
                id="proj-chal-es"
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.challengeEs}
                onChange={(e) => setDraft({ ...draft, challengeEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-arch-es">Arquitectura (ES)</label>
              <textarea
                id="proj-arch-es"
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.architectureEs}
                onChange={(e) => setDraft({ ...draft, architectureEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-imp-es">Impacto (ES)</label>
              <textarea
                id="proj-imp-es"
                className="textarea"
                style={{ minHeight: 74 }}
                value={draft.impactEs}
                onChange={(e) => setDraft({ ...draft, impactEs: e.target.value })}
              />
            </div>
          </section>

          <section className="admin-section-card">
            <h3 className="admin-section-title">Content · English</h3>
            <div className="field">
              <label htmlFor="proj-title-en">Title (EN)</label>
              <input
                id="proj-title-en"
                className="input"
                required
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-sum-en">Summary (EN)</label>
              <textarea
                id="proj-sum-en"
                className="textarea"
                style={{ minHeight: 84 }}
                required
                value={draft.summaryEn}
                onChange={(e) => setDraft({ ...draft, summaryEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-chal-en">Challenge (EN)</label>
              <textarea
                id="proj-chal-en"
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.challengeEn}
                onChange={(e) => setDraft({ ...draft, challengeEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-arch-en">Architecture (EN)</label>
              <textarea
                id="proj-arch-en"
                className="textarea"
                style={{ minHeight: 84 }}
                value={draft.architectureEn}
                onChange={(e) => setDraft({ ...draft, architectureEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="proj-imp-en">Impact (EN)</label>
              <textarea
                id="proj-imp-en"
                className="textarea"
                style={{ minHeight: 74 }}
                value={draft.impactEn}
                onChange={(e) => setDraft({ ...draft, impactEn: e.target.value })}
              />
            </div>
          </section>

          <section className="admin-section-card">
            <h3 className="admin-section-title">Multimedia y estado</h3>
            <div className="upload-box">
              <span
                style={{
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <ImagePlus size={16} style={{ color: 'var(--accent)' }} />
                Portada en S3 (solo JPG, PNG o WebP · máx. 6 MB)
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleCoverUpload}
              />
              <input
                className="input mono"
                value={draft.coverImagePath}
                onChange={(e) => setDraft({ ...draft, coverImagePath: e.target.value })}
                placeholder="/assets/project-rsh-architecture.jpg o public/media/projects/..."
              />
              {uploadPct > 0 && uploadPct < 100 && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${uploadPct}%` }} />
                </div>
              )}
              {uploadMsg && (
                <span style={{ fontSize: '0.82rem', color: 'var(--accent)' }}>{uploadMsg}</span>
              )}
            </div>

            <div className="form-row-2">
              <div className="field">
                <label htmlFor="proj-repo">Repo URL (https://)</label>
                <input
                  id="proj-repo"
                  className="input mono"
                  value={draft.repoUrl}
                  onChange={(e) => setDraft({ ...draft, repoUrl: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="proj-live">Live URL (https://)</label>
                <input
                  id="proj-live"
                  className="input mono"
                  value={draft.liveUrl}
                  onChange={(e) => setDraft({ ...draft, liveUrl: e.target.value })}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.9rem' }}>
              <label
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={draft.published}
                  onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                />
                Publicado
              </label>
              <label
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                />
                Destacado
              </label>
            </div>
          </section>

          {confirmDelete && selectedKey !== 'new' ? (
            <div className="confirm-delete-bar" role="alert">
              <span>¿Eliminar este proyecto permanentemente?</span>
              <div className="confirm-delete-actions">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onDelete(draft);
                      handleCreateNew();
                      setMobileView('list');
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Trash2 size={14} />
                  Sí, eliminar
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={busy}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="admin-sticky-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                <Save size={15} />
                Guardar proyecto
              </button>
              {selectedKey !== 'new' && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={() => setConfirmDelete(true)}
                >
                  <Trash2 size={15} />
                  Eliminar
                </button>
              )}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
