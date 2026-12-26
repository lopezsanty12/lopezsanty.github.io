'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, Plus, Save, Trash2 } from 'lucide-react';
import type { ServiceData } from '@/lib/types';

interface ServicesTabProps {
  services: ServiceData[];
  onReorder?: (index: number, direction: 'up' | 'down') => Promise<void>;
  onSave: (service: ServiceData) => Promise<void>;
  onDelete: (service: ServiceData) => Promise<void>;
}

function emptyService(sortOrder: number): ServiceData {
  return {
    slug: '',
    sortOrder,
    iconKey: 'layers',
    titleEs: '',
    titleEn: '',
    descriptionEs: '',
    descriptionEn: '',
    highlightsEs: [],
    highlightsEn: [],
    published: true,
  };
}

export default function ServicesTab({ services, onReorder, onSave, onDelete }: ServicesTabProps) {
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [selectedKey, setSelectedKey] = useState<string>(
    services[0]?.id ?? services[0]?.slug ?? 'new'
  );
  const [draft, setDraft] = useState<ServiceData>(services[0] ?? emptyService(services.length + 1));
  const [highlightsEsText, setHighlightsEsText] = useState(
    (services[0]?.highlightsEs ?? []).join('\n')
  );
  const [highlightsEnText, setHighlightsEnText] = useState(
    (services[0]?.highlightsEn ?? []).join('\n')
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (selectedKey === 'new' || services.length === 0) return;
    const match = services.find((item) => (item.id ?? item.slug) === selectedKey);
    if (!match) {
      const first = services[0];
      setSelectedKey(first.id ?? first.slug);
      setDraft(first);
      setHighlightsEsText(first.highlightsEs.join('\n'));
      setHighlightsEnText(first.highlightsEn.join('\n'));
      setConfirmDelete(false);
    }
  }, [services, selectedKey]);

  const selectService = (service: ServiceData) => {
    setSelectedKey(service.id ?? service.slug);
    setDraft(service);
    setHighlightsEsText(service.highlightsEs.join('\n'));
    setHighlightsEnText(service.highlightsEn.join('\n'));
    setConfirmDelete(false);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleNew = () => {
    const fresh = emptyService(services.length + 1);
    setSelectedKey('new');
    setDraft(fresh);
    setHighlightsEsText('');
    setHighlightsEnText('');
    setConfirmDelete(false);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const highlightsEs = highlightsEsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const highlightsEn = highlightsEnText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);
      const slug =
        draft.slug.trim() ||
        draft.titleEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
      await onSave({ ...draft, slug, highlightsEs, highlightsEn });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-split" data-mobile-view={mobileView}>
      <div className="admin-panel admin-list-pane" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: '0.96rem' }}>Servicios ({services.length})</strong>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleNew}>
            <Plus size={15} />
            Nuevo
          </button>
        </div>

        <div className="admin-list">
          {services.map((item, idx) => {
            const key = item.id ?? item.slug;
            return (
              <div key={key} className="admin-reorder-row">
                <button
                  type="button"
                  className={`admin-list-item ${selectedKey === key ? 'selected' : ''}`}
                  onClick={() => selectService(item)}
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
                      #{item.sortOrder}
                    </span>
                  </div>
                  <span
                    className="mono"
                    style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                  >
                    {item.slug}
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
                      disabled={busy || idx === services.length - 1}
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
            Servicios
          </button>
          <span className="mobile-back-title">
            {selectedKey === 'new' ? 'Nuevo servicio' : draft.titleEs || draft.slug}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          <section className="admin-section-card">
            <h3 className="admin-section-title">Datos clave</h3>
            <div className="form-row-2">
              <div className="field">
                <label htmlFor="svc-slug">Slug</label>
                <input
                  id="svc-slug"
                  className="input mono"
                  required
                  value={draft.slug}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="svc-order">Orden</label>
                  <input
                    id="svc-order"
                    type="number"
                    className="input"
                    value={draft.sortOrder}
                    onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) || 1 })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="svc-icon">Icono</label>
                  <select
                    id="svc-icon"
                    className="select"
                    value={draft.iconKey}
                    onChange={(e) => setDraft({ ...draft, iconKey: e.target.value })}
                  >
                    <option value="database">database</option>
                    <option value="cpu">cpu</option>
                    <option value="cloud">cloud</option>
                    <option value="activity">activity</option>
                    <option value="shield">shield</option>
                    <option value="layers">layers</option>
                  </select>
                </div>
              </div>
            </div>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                fontSize: '0.9rem',
              }}
            >
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
              />
              Publicado en la web
            </label>
          </section>

          <section className="admin-section-card">
            <h3 className="admin-section-title">Contenido · Español</h3>
            <div className="field">
              <label htmlFor="svc-title-es">Título (ES)</label>
              <input
                id="svc-title-es"
                className="input"
                required
                value={draft.titleEs}
                onChange={(e) => setDraft({ ...draft, titleEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="svc-desc-es">Descripción (ES)</label>
              <textarea
                id="svc-desc-es"
                className="textarea"
                style={{ minHeight: 88 }}
                required
                value={draft.descriptionEs}
                onChange={(e) => setDraft({ ...draft, descriptionEs: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="svc-hl-es">Puntos clave (ES — 1 por línea)</label>
              <textarea
                id="svc-hl-es"
                className="textarea"
                style={{ minHeight: 100 }}
                value={highlightsEsText}
                onChange={(e) => setHighlightsEsText(e.target.value)}
              />
            </div>
          </section>

          <section className="admin-section-card">
            <h3 className="admin-section-title">Content · English</h3>
            <div className="field">
              <label htmlFor="svc-title-en">Title (EN)</label>
              <input
                id="svc-title-en"
                className="input"
                required
                value={draft.titleEn}
                onChange={(e) => setDraft({ ...draft, titleEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="svc-desc-en">Description (EN)</label>
              <textarea
                id="svc-desc-en"
                className="textarea"
                style={{ minHeight: 88 }}
                required
                value={draft.descriptionEn}
                onChange={(e) => setDraft({ ...draft, descriptionEn: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="svc-hl-en">Key points (EN — 1 per line)</label>
              <textarea
                id="svc-hl-en"
                className="textarea"
                style={{ minHeight: 100 }}
                value={highlightsEnText}
                onChange={(e) => setHighlightsEnText(e.target.value)}
              />
            </div>
          </section>

          {confirmDelete && selectedKey !== 'new' ? (
            <div className="confirm-delete-bar" role="alert">
              <span>¿Eliminar este servicio permanentemente?</span>
              <div className="confirm-delete-actions">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await onDelete(draft);
                      handleNew();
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
                Guardar servicio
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
