'use client';

import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import type { EducationData, ExperienceData } from '@/lib/types';

interface TrajectoryTabProps {
  experiences: ExperienceData[];
  education: EducationData[];
  onSaveExperience: (item: ExperienceData) => Promise<void>;
  onDeleteExperience: (item: ExperienceData) => Promise<void>;
  onSaveEducation: (item: EducationData) => Promise<void>;
  onDeleteEducation: (item: EducationData) => Promise<void>;
}

function emptyExp(sortOrder: number): ExperienceData {
  return {
    sortOrder,
    roleEs: '',
    roleEn: '',
    organization: '',
    location: '',
    periodEs: '',
    periodEn: '',
    bulletsEs: [],
    bulletsEn: [],
    current: false,
    published: true,
  };
}

function emptyEdu(sortOrder: number): EducationData {
  return {
    sortOrder,
    degreeEs: '',
    degreeEn: '',
    institution: '',
    yearEs: '',
    yearEn: '',
    distinctionEs: '',
    distinctionEn: '',
    published: true,
  };
}

export default function TrajectoryTab({
  experiences,
  education,
  onSaveExperience,
  onDeleteExperience,
  onSaveEducation,
  onDeleteEducation,
}: TrajectoryTabProps) {
  const [subTab, setSubTab] = useState<'experience' | 'education'>('experience');
  const [expDraft, setExpDraft] = useState<ExperienceData>(experiences[0] ?? emptyExp(experiences.length + 1));
  const [expKey, setExpKey] = useState<string>(experiences[0]?.id ?? `${experiences[0]?.sortOrder ?? 'new'}`);
  const [bulletsEsText, setBulletsEsText] = useState((experiences[0]?.bulletsEs ?? []).join('\n'));
  const [bulletsEnText, setBulletsEnText] = useState((experiences[0]?.bulletsEn ?? []).join('\n'));

  const [eduDraft, setEduDraft] = useState<EducationData>(education[0] ?? emptyEdu(education.length + 1));
  const [eduKey, setEduKey] = useState<string>(education[0]?.id ?? `${education[0]?.sortOrder ?? 'new'}`);
  const [busy, setBusy] = useState(false);

  const selectExp = (item: ExperienceData) => {
    setExpKey(item.id ?? String(item.sortOrder));
    setExpDraft(item);
    setBulletsEsText(item.bulletsEs.join('\n'));
    setBulletsEnText(item.bulletsEn.join('\n'));
  };

  const selectEdu = (item: EducationData) => {
    setEduKey(item.id ?? String(item.sortOrder));
    setEduDraft(item);
  };

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className={`filter-btn ${subTab === 'experience' ? 'active' : ''}`}
          onClick={() => setSubTab('experience')}
        >
          Experiencia Laboral ({experiences.length})
        </button>
        <button
          type="button"
          className={`filter-btn ${subTab === 'education' ? 'active' : ''}`}
          onClick={() => setSubTab('education')}
        >
          Educación ({education.length})
        </button>
      </div>

      {subTab === 'experience' ? (
        <div className="admin-split">
          <div className="admin-panel" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Posiciones</strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setExpKey('new');
                  setExpDraft(emptyExp(experiences.length + 1));
                  setBulletsEsText('');
                  setBulletsEnText('');
                }}
              >
                <Plus size={14} />
                Nueva
              </button>
            </div>
            <div className="admin-list">
              {experiences.map((item) => {
                const key = item.id ?? String(item.sortOrder);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`admin-list-item ${expKey === key ? 'selected' : ''}`}
                    onClick={() => selectExp(item)}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>{item.roleEs}</strong>
                    <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {item.organization} · {item.periodEs}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="admin-panel">
            <form
              className="form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                try {
                  await onSaveExperience({
                    ...expDraft,
                    bulletsEs: bulletsEsText.split('\n').map((s) => s.trim()).filter(Boolean),
                    bulletsEn: bulletsEnText.split('\n').map((s) => s.trim()).filter(Boolean),
                  });
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div className="form-row-2">
                <div className="field">
                  <label>Rol (ES)</label>
                  <input
                    className="input"
                    required
                    value={expDraft.roleEs}
                    onChange={(e) => setExpDraft({ ...expDraft, roleEs: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Role (EN)</label>
                  <input
                    className="input"
                    required
                    value={expDraft.roleEn}
                    onChange={(e) => setExpDraft({ ...expDraft, roleEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Organización</label>
                  <input
                    className="input"
                    required
                    value={expDraft.organization}
                    onChange={(e) => setExpDraft({ ...expDraft, organization: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Ubicación</label>
                  <input
                    className="input"
                    required
                    value={expDraft.location}
                    onChange={(e) => setExpDraft({ ...expDraft, location: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Periodo (ES)</label>
                  <input
                    className="input"
                    required
                    value={expDraft.periodEs}
                    onChange={(e) => setExpDraft({ ...expDraft, periodEs: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Period (EN)</label>
                  <input
                    className="input"
                    required
                    value={expDraft.periodEn}
                    onChange={(e) => setExpDraft({ ...expDraft, periodEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Logros (ES — 1 por línea)</label>
                  <textarea
                    className="textarea"
                    value={bulletsEsText}
                    onChange={(e) => setBulletsEsText(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Highlights (EN — 1 per line)</label>
                  <textarea
                    className="textarea"
                    value={bulletsEnText}
                    onChange={(e) => setBulletsEnText(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.88rem' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={expDraft.current}
                    onChange={(e) => setExpDraft({ ...expDraft, current: e.target.checked })}
                  />
                  Rol actual
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={expDraft.published}
                    onChange={(e) => setExpDraft({ ...expDraft, published: e.target.checked })}
                  />
                  Publicado
                </label>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <Save size={14} />
                  Guardar experiencia
                </button>
                {expKey !== 'new' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onDeleteExperience(expDraft);
                        setExpKey('new');
                        setExpDraft(emptyExp(experiences.length));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                    Eliminar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      ) : (
        <div className="admin-split">
          <div className="admin-panel" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Programas</strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEduKey('new');
                  setEduDraft(emptyEdu(education.length + 1));
                }}
              >
                <Plus size={14} />
                Nuevo
              </button>
            </div>
            <div className="admin-list">
              {education.map((item) => {
                const key = item.id ?? String(item.sortOrder);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`admin-list-item ${eduKey === key ? 'selected' : ''}`}
                    onClick={() => selectEdu(item)}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>{item.degreeEs}</strong>
                    <span className="mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {item.yearEs}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="admin-panel">
            <form
              className="form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                try {
                  await onSaveEducation(eduDraft);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <div className="form-row-2">
                <div className="field">
                  <label>Título (ES)</label>
                  <input
                    className="input"
                    required
                    value={eduDraft.degreeEs}
                    onChange={(e) => setEduDraft({ ...eduDraft, degreeEs: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Degree (EN)</label>
                  <input
                    className="input"
                    required
                    value={eduDraft.degreeEn}
                    onChange={(e) => setEduDraft({ ...eduDraft, degreeEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="field">
                <label>Institución / Enfoque</label>
                <input
                  className="input"
                  required
                  value={eduDraft.institution}
                  onChange={(e) => setEduDraft({ ...eduDraft, institution: e.target.value })}
                />
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Año / Estado (ES)</label>
                  <input
                    className="input"
                    required
                    value={eduDraft.yearEs}
                    onChange={(e) => setEduDraft({ ...eduDraft, yearEs: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Year / Status (EN)</label>
                  <input
                    className="input"
                    required
                    value={eduDraft.yearEn}
                    onChange={(e) => setEduDraft({ ...eduDraft, yearEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-row-2">
                <div className="field">
                  <label>Distinción (ES, opcional)</label>
                  <input
                    className="input"
                    value={eduDraft.distinctionEs}
                    onChange={(e) => setEduDraft({ ...eduDraft, distinctionEs: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label>Distinction (EN, optional)</label>
                  <input
                    className="input"
                    value={eduDraft.distinctionEn}
                    onChange={(e) => setEduDraft({ ...eduDraft, distinctionEn: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  <Save size={14} />
                  Guardar educación
                </button>
                {eduKey !== 'new' && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onDeleteEducation(eduDraft);
                        setEduKey('new');
                        setEduDraft(emptyEdu(education.length));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Trash2 size={14} />
                    Eliminar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
