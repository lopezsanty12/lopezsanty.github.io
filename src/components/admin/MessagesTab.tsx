'use client';

import { useState } from 'react';
import { Mail, Save, Trash2 } from 'lucide-react';
import type { ContactMessageData, MessageStatus } from '@/lib/types';

interface MessagesTabProps {
  messages: ContactMessageData[];
  onUpdate: (msg: ContactMessageData, status: MessageStatus, adminNotes: string) => Promise<void>;
  onDelete: (msg: ContactMessageData) => Promise<void>;
}

const STATUS_OPTIONS: Array<'ALL' | MessageStatus> = ['ALL', 'NEW', 'READ', 'REPLIED', 'ARCHIVED'];

export default function MessagesTab({ messages, onUpdate, onDelete }: MessagesTabProps) {
  const [filter, setFilter] = useState<'ALL' | MessageStatus>('ALL');
  const [selectedId, setSelectedId] = useState<string>(messages[0]?.id ?? '');
  const [draftStatus, setDraftStatus] = useState<MessageStatus>(messages[0]?.status ?? 'NEW');
  const [draftNotes, setDraftNotes] = useState<string>(messages[0]?.adminNotes ?? '');
  const [busy, setBusy] = useState(false);

  const filtered =
    filter === 'ALL' ? messages : messages.filter((item) => item.status === filter);

  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  const handleSelect = (msg: ContactMessageData) => {
    setSelectedId(msg.id ?? '');
    setDraftStatus(msg.status);
    setDraftNotes(msg.adminNotes);
  };

  const handleSave = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await onUpdate(selected, draftStatus, draftNotes);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await onDelete(selected);
      setSelectedId('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="filter-bar" style={{ marginBottom: 0 }}>
        {STATUS_OPTIONS.map((key) => (
          <button
            key={key}
            type="button"
            className={`filter-btn ${filter === key ? 'active' : ''}`}
            onClick={() => setFilter(key)}
          >
            {key === 'ALL' ? `Todos (${messages.length})` : key}
          </button>
        ))}
      </div>

      <div className="admin-split">
        <div className="admin-panel">
          <div className="admin-list">
            {filtered.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No hay mensajes en esta categoría.
              </p>
            ) : (
              filtered.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  className={`admin-list-item ${selected?.id === msg.id ? 'selected' : ''}`}
                  onClick={() => handleSelect(msg)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.92rem' }}>{msg.name}</strong>
                    <span className={`status-badge ${msg.status === 'NEW' ? 'accent' : 'neutral'}`}>
                      {msg.status}
                    </span>
                  </div>
                  <span className="mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {msg.email}
                  </span>
                  <span
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--text-secondary)',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {msg.message}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="admin-panel">
          {!selected ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              Selecciona un mensaje para ver su detalle y actualizar su estado.
            </p>
          ) : (
            <div className="form-grid">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{selected.name}</h3>
                  <p className="mono" style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--accent)' }}>
                    {selected.email}
                    {selected.organization ? ` · ${selected.organization}` : ''}
                  </p>
                </div>
                <a
                  href={`mailto:${selected.email}?subject=${encodeURIComponent(
                    `Re: ${selected.serviceInterest || 'Consulta en lopezsanty.com'}`
                  )}`}
                  className="btn btn-secondary btn-sm"
                >
                  <Mail size={14} />
                  Responder
                </a>
              </div>

              {selected.serviceInterest && (
                <div className="tag" style={{ width: 'fit-content' }}>
                  {selected.serviceInterest}
                </div>
              )}

              <div
                style={{
                  background: 'var(--surface-inset)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  padding: 16,
                  color: 'var(--text)',
                  whiteSpace: 'pre-wrap',
                  fontSize: '0.94rem',
                  lineHeight: 1.6,
                }}
              >
                {selected.message}
              </div>

              <div className="form-row-2">
                <div className="field">
                  <label htmlFor="msg-status">Estado</label>
                  <select
                    id="msg-status"
                    className="select"
                    value={draftStatus}
                    onChange={(event) => setDraftStatus(event.target.value as MessageStatus)}
                  >
                    <option value="NEW">NEW</option>
                    <option value="READ">READ</option>
                    <option value="REPLIED">REPLIED</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>
                <div className="field">
                  <label>Idioma del formulario</label>
                  <div className="input mono" style={{ color: 'var(--text-secondary)' }}>
                    {selected.locale.toUpperCase()}
                  </div>
                </div>
              </div>

              <div className="field">
                <label htmlFor="msg-notes">Notas internas</label>
                <textarea
                  id="msg-notes"
                  className="textarea"
                  style={{ minHeight: 88 }}
                  value={draftNotes}
                  onChange={(event) => setDraftNotes(event.target.value)}
                  placeholder="Seguimiento, fecha de llamada o propuesta..."
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={busy}>
                  <Save size={14} />
                  Guardar cambios
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleDelete} disabled={busy}>
                  <Trash2 size={14} />
                  Eliminar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
