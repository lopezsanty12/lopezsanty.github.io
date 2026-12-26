'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Mail,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  countMessagesByStatus,
  filterAdminMessages,
  formatRelativeDateEs,
  getInitials,
} from '@/lib/admin-utils';
import { ADMIN_STATUS_LABELS } from '@/lib/i18n';
import { sanitizeMailtoHref, serializeMessagesToSafeCsv } from '@/lib/security';
import type { ContactMessageData, MessageStatus } from '@/lib/types';

interface MessagesTabProps {
  messages: ContactMessageData[];
  onUpdate: (msg: ContactMessageData, status: MessageStatus, adminNotes: string) => Promise<void>;
  onAutoRead?: (msg: ContactMessageData) => Promise<void>;
  onMarkAllRead?: () => Promise<void>;
  onDelete: (msg: ContactMessageData) => Promise<void>;
}

const STATUS_FILTERS: Array<'ALL' | MessageStatus> = ['ALL', 'NEW', 'READ', 'REPLIED', 'ARCHIVED'];
const STATUS_CHOICES: MessageStatus[] = ['NEW', 'READ', 'REPLIED', 'ARCHIVED'];

function badgeToneForStatus(status: MessageStatus): string {
  if (status === 'NEW') return 'accent';
  if (status === 'REPLIED') return 'live';
  return 'neutral';
}

export default function MessagesTab({
  messages,
  onUpdate,
  onAutoRead,
  onMarkAllRead,
  onDelete,
}: MessagesTabProps) {
  const [filter, setFilter] = useState<'ALL' | MessageStatus>('ALL');
  const [query, setQuery] = useState('');
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');
  const [selectedId, setSelectedId] = useState<string>(messages[0]?.id ?? '');
  const [draftStatus, setDraftStatus] = useState<MessageStatus>(messages[0]?.status ?? 'NEW');
  const [draftNotes, setDraftNotes] = useState<string>(messages[0]?.adminNotes ?? '');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => countMessagesByStatus(messages), [messages]);
  const filtered = useMemo(
    () => filterAdminMessages(messages, filter, query),
    [messages, filter, query]
  );

  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;
  const selectedIdVal = selected?.id ?? '';
  const selectedStatus = selected?.status;
  const selectedNotes = selected?.adminNotes;

  useEffect(() => {
    if (!selectedIdVal || !selectedStatus) {
      setConfirmDelete(false);
      return;
    }
    setDraftStatus(selectedStatus);
    setDraftNotes(selectedNotes ?? '');
    setConfirmDelete(false);
  }, [selectedIdVal, selectedStatus, selectedNotes]);

  const handleSelect = (msg: ContactMessageData) => {
    setSelectedId(msg.id ?? '');
    const nextStatus: MessageStatus = msg.status === 'NEW' ? 'READ' : msg.status;
    setDraftStatus(nextStatus);
    setDraftNotes(msg.adminNotes);
    setConfirmDelete(false);
    setMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (msg.status === 'NEW' && onAutoRead) {
      void onAutoRead(msg);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) return;
    const csv = serializeMessagesToSafeCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `mensajes-lopezsanty-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleQuickStatus = async (status: MessageStatus) => {
    if (!selected || busy) return;
    setDraftStatus(status);
    setBusy(true);
    try {
      await onUpdate(selected, status, draftNotes);
    } finally {
      setBusy(false);
    }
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

  const handleConfirmDelete = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await onDelete(selected);
      setSelectedId('');
      setConfirmDelete(false);
      setMobileView('list');
    } finally {
      setBusy(false);
    }
  };

  const replyHref = selected
    ? sanitizeMailtoHref(
        selected.email,
        `Re: ${selected.serviceInterest || 'Consulta en lopezsanty.com'}`
      )
    : '#';

  return (
    <div className="messages-tab-root" data-mobile-view={mobileView}>
      <div className="messages-list-chrome">
        <div className="admin-kpi-strip" aria-label="Resumen de mensajes">
          <div className="admin-kpi-chip accent">
            <strong>{counts.NEW}</strong>
            <span>Nuevos</span>
          </div>
          <div className="admin-kpi-chip">
            <strong>{counts.ALL}</strong>
            <span>Total</span>
          </div>
          <div className="admin-kpi-chip ok">
            <strong>{counts.REPLIED}</strong>
            <span>Respondidos</span>
          </div>
        </div>

        <div className="admin-search-wrap">
          <Search size={16} className="admin-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input admin-search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nombre, correo, empresa o texto..."
            aria-label="Buscar mensajes"
          />
          {query && (
            <button
              type="button"
              className="admin-search-clear"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="admin-filter-strip" role="tablist" aria-label="Filtrar mensajes por estado">
          {STATUS_FILTERS.map((key) => {
            const label = key === 'ALL' ? 'Todos' : ADMIN_STATUS_LABELS[key];
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                className={`filter-btn ${filter === key ? 'active' : ''}`}
                onClick={() => setFilter(key)}
              >
                {label} ({counts[key]})
              </button>
            );
          })}
        </div>

        <div className="admin-inbox-toolbar">
          <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {filtered.length} {filtered.length === 1 ? 'resultado' : 'resultados'}
          </span>
          <div className="admin-inbox-actions">
            {counts.NEW > 0 && onMarkAllRead && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void onMarkAllRead()}
              >
                <CheckCheck size={14} />
                Marcar leídos ({counts.NEW})
              </button>
            )}
            <button
              type="button"
              id="admin-export-csv-btn"
              className="btn btn-ghost btn-sm"
              onClick={handleExportCsv}
              disabled={filtered.length === 0}
              title="Exportar mensajes visibles en CSV seguro (protegido contra fórmulas)"
            >
              <Download size={14} />
              Exportar CSV
            </button>
          </div>
        </div>
      </div>

      <div className="admin-split" data-mobile-view={mobileView}>
        <div className="admin-panel admin-list-pane">
          <div className="admin-list">
            {filtered.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No hay mensajes que coincidan con el filtro actual.
              </p>
            ) : (
              filtered.map((msg) => {
                const isSelected = selected?.id === msg.id;
                const relDate = formatRelativeDateEs(msg.createdAt);
                return (
                  <button
                    key={msg.id}
                    type="button"
                    className={`admin-list-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleSelect(msg)}
                  >
                    <div className="msg-card-row">
                      <span className="msg-avatar" aria-hidden="true">
                        {getInitials(msg.name)}
                        {msg.status === 'NEW' && <span className="msg-unread-dot" />}
                      </span>
                      <div className="msg-card-main">
                        <div className="msg-card-top">
                          <strong className="msg-card-name">{msg.name}</strong>
                          {relDate && <span className="msg-card-date mono">{relDate}</span>}
                        </div>
                        <span className="msg-card-email mono">{msg.email}</span>
                        <span className="msg-card-snippet">{msg.message}</span>
                        <div className="msg-card-meta-row">
                          <span className={`status-badge ${badgeToneForStatus(msg.status)}`}>
                            {ADMIN_STATUS_LABELS[msg.status]}
                          </span>
                          {msg.serviceInterest && (
                            <span
                              className="tag"
                              style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                            >
                              {msg.serviceInterest}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight size={17} className="msg-chevron" aria-hidden="true" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="admin-panel admin-detail-pane">
          <div className="mobile-back-bar">
            <button type="button" className="text-link-btn" onClick={() => setMobileView('list')}>
              <ChevronLeft size={18} />
              Mensajes
            </button>
            {selected && (
              <span className={`status-badge ${badgeToneForStatus(draftStatus)}`}>
                {ADMIN_STATUS_LABELS[draftStatus]}
              </span>
            )}
          </div>

          {!selected ? (
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>
              Selecciona un mensaje para ver su detalle y actualizar su estado.
            </p>
          ) : (
            <div className="form-grid">
              <div style={{ display: 'grid', gap: 10 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ margin: 0, fontSize: '1.18rem', lineHeight: 1.25 }}>
                      {selected.name}
                    </h2>
                    <p
                      className="mono"
                      style={{
                        margin: '4px 0 0',
                        fontSize: '0.8rem',
                        color: 'var(--accent)',
                        wordBreak: 'break-all',
                      }}
                    >
                      {selected.email}
                      {selected.organization ? ` · ${selected.organization}` : ''}
                    </p>
                  </div>
                  {selected.createdAt && (
                    <span
                      className="mono"
                      style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}
                    >
                      {formatRelativeDateEs(selected.createdAt)} · {selected.locale.toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="msg-quick-actions">
                  <a href={replyHref} className="btn btn-primary btn-sm">
                    <Mail size={15} />
                    Responder
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => void handleCopyEmail(selected.email)}
                  >
                    {copiedEmail ? <Check size={15} /> : <Copy size={15} />}
                    {copiedEmail ? 'Copiado' : 'Copiar correo'}
                  </button>
                </div>
              </div>

              {selected.serviceInterest && (
                <div className="tag" style={{ width: 'fit-content' }}>
                  {selected.serviceInterest}
                </div>
              )}

              <div className="msg-body-box">{selected.message}</div>

              <div className="field">
                <label>Estado (cambio rápido)</label>
                <div className="status-seg-group" role="group" aria-label="Estado del mensaje">
                  {STATUS_CHOICES.map((choice) => (
                    <button
                      key={choice}
                      type="button"
                      className={`status-seg-btn ${draftStatus === choice ? 'active' : ''}`}
                      disabled={busy}
                      onClick={() => void handleQuickStatus(choice)}
                    >
                      {ADMIN_STATUS_LABELS[choice]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="msg-notes">Notas internas</label>
                <textarea
                  id="msg-notes"
                  className="textarea"
                  style={{ minHeight: 92 }}
                  value={draftNotes}
                  onChange={(event) => setDraftNotes(event.target.value)}
                  placeholder="Seguimiento, fecha de llamada o propuesta..."
                />
              </div>

              {confirmDelete ? (
                <div className="confirm-delete-bar" role="alert">
                  <span>¿Eliminar este mensaje de forma permanente?</span>
                  <div className="confirm-delete-actions">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => void handleConfirmDelete()}
                      disabled={busy}
                    >
                      <Trash2 size={14} />
                      Sí, eliminar
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmDelete(false)}
                      disabled={busy}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="admin-sticky-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => void handleSave()}
                    disabled={busy}
                  >
                    <Save size={15} />
                    Guardar notas
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => setConfirmDelete(true)}
                    disabled={busy}
                  >
                    <Trash2 size={15} />
                    Eliminar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
