'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, Plus, Save, Trash2 } from 'lucide-react';
import type { EducationData, ExperienceData, SkillCategoryData } from '@/lib/types';

interface TrajectoryTabProps {
  experiences: ExperienceData[];
  education: EducationData[];
  skillCategories: SkillCategoryData[];
  onReorderExperience?: (index: number, direction: 'up' | 'down') => Promise<void>;
  onReorderEducation?: (index: number, direction: 'up' | 'down') => Promise<void>;
  onReorderSkills?: (index: number, direction: 'up' | 'down') => Promise<void>;
  onSaveExperience: (item: ExperienceData) => Promise<void>;
  onDeleteExperience: (item: ExperienceData) => Promise<void>;
  onSaveEducation: (item: EducationData) => Promise<void>;
  onDeleteEducation: (item: EducationData) => Promise<void>;
  onSaveSkillCategory: (item: SkillCategoryData) => Promise<void>;
  onDeleteSkillCategory: (item: SkillCategoryData) => Promise<void>;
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

function emptySkill(sortOrder: number): SkillCategoryData {
  return {
    sortOrder,
    nameEs: '',
    nameEn: '',
    skills: [],
    published: true,
  };
}

export default function TrajectoryTab({
  experiences,
  education,
  skillCategories,
  onReorderExperience,
  onReorderEducation,
  onReorderSkills,
  onSaveExperience,
  onDeleteExperience,
  onSaveEducation,
  onDeleteEducation,
  onSaveSkillCategory,
  onDeleteSkillCategory,
}: TrajectoryTabProps) {
  const [subTab, setSubTab] = useState<'experience' | 'education' | 'skills'>('experience');
  const [expMobileView, setExpMobileView] = useState<'list' | 'detail'>('list');
  const [eduMobileView, setEduMobileView] = useState<'list' | 'detail'>('list');
  const [skillMobileView, setSkillMobileView] = useState<'list' | 'detail'>('list');

  const [expDraft, setExpDraft] = useState<ExperienceData>(
    experiences[0] ?? emptyExp(experiences.length + 1)
  );
  const [expKey, setExpKey] = useState<string>(
    experiences[0]?.id ?? `${experiences[0]?.sortOrder ?? 'new'}`
  );
  const [bulletsEsText, setBulletsEsText] = useState((experiences[0]?.bulletsEs ?? []).join('\n'));
  const [bulletsEnText, setBulletsEnText] = useState((experiences[0]?.bulletsEn ?? []).join('\n'));

  const [eduDraft, setEduDraft] = useState<EducationData>(
    education[0] ?? emptyEdu(education.length + 1)
  );
  const [eduKey, setEduKey] = useState<string>(
    education[0]?.id ?? `${education[0]?.sortOrder ?? 'new'}`
  );

  const [skillDraft, setSkillDraft] = useState<SkillCategoryData>(
    skillCategories[0] ?? emptySkill(skillCategories.length + 1)
  );
  const [skillKey, setSkillKey] = useState<string>(
    skillCategories[0]?.id ?? `${skillCategories[0]?.sortOrder ?? 'new'}`
  );
  const [skillsText, setSkillsText] = useState((skillCategories[0]?.skills ?? []).join(', '));

  const [confirmDeleteExp, setConfirmDeleteExp] = useState(false);
  const [confirmDeleteEdu, setConfirmDeleteEdu] = useState(false);
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (expKey === 'new' || experiences.length === 0) return;
    const match = experiences.find((item) => (item.id ?? String(item.sortOrder)) === expKey);
    if (!match) {
      const first = experiences[0];
      setExpKey(first.id ?? String(first.sortOrder));
      setExpDraft(first);
      setBulletsEsText(first.bulletsEs.join('\n'));
      setBulletsEnText(first.bulletsEn.join('\n'));
      setConfirmDeleteExp(false);
    }
  }, [experiences, expKey]);

  useEffect(() => {
    if (eduKey === 'new' || education.length === 0) return;
    const match = education.find((item) => (item.id ?? String(item.sortOrder)) === eduKey);
    if (!match) {
      const first = education[0];
      setEduKey(first.id ?? String(first.sortOrder));
      setEduDraft(first);
      setConfirmDeleteEdu(false);
    }
  }, [education, eduKey]);

  useEffect(() => {
    if (skillKey === 'new' || skillCategories.length === 0) return;
    const match = skillCategories.find((item) => (item.id ?? String(item.sortOrder)) === skillKey);
    if (!match) {
      const first = skillCategories[0];
      setSkillKey(first.id ?? String(first.sortOrder));
      setSkillDraft(first);
      setSkillsText(first.skills.join(', '));
      setConfirmDeleteSkill(false);
    }
  }, [skillCategories, skillKey]);

  const selectExp = (item: ExperienceData) => {
    setExpKey(item.id ?? String(item.sortOrder));
    setExpDraft(item);
    setBulletsEsText(item.bulletsEs.join('\n'));
    setBulletsEnText(item.bulletsEn.join('\n'));
    setConfirmDeleteExp(false);
    setExpMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const selectEdu = (item: EducationData) => {
    setEduKey(item.id ?? String(item.sortOrder));
    setEduDraft(item);
    setConfirmDeleteEdu(false);
    setEduMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const selectSkill = (item: SkillCategoryData) => {
    setSkillKey(item.id ?? String(item.sortOrder));
    setSkillDraft(item);
    setSkillsText(item.skills.join(', '));
    setConfirmDeleteSkill(false);
    setSkillMobileView('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div
        className="admin-subtabs admin-subtabs-3"
        role="tablist"
        aria-label="Categorías de trayectoria y stack"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'experience'}
          className={`admin-subtab-btn ${subTab === 'experience' ? 'active' : ''}`}
          onClick={() => setSubTab('experience')}
        >
          Experiencia ({experiences.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'education'}
          className={`admin-subtab-btn ${subTab === 'education' ? 'active' : ''}`}
          onClick={() => setSubTab('education')}
        >
          Educación ({education.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'skills'}
          className={`admin-subtab-btn ${subTab === 'skills' ? 'active' : ''}`}
          onClick={() => setSubTab('skills')}
        >
          Stack ({skillCategories.length})
        </button>
      </div>

      {subTab === 'experience' && (
        <div className="admin-split" data-mobile-view={expMobileView}>
          <div className="admin-panel admin-list-pane" style={{ display: 'grid', gap: 12 }}>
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
                  setConfirmDeleteExp(false);
                  setExpMobileView('detail');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                <Plus size={15} />
                Nueva
              </button>
            </div>
            <div className="admin-list">
              {experiences.map((item, idx) => {
                const key = item.id ?? String(item.sortOrder);
                return (
                  <div key={key} className="admin-reorder-row">
                    <button
                      type="button"
                      className={`admin-list-item ${expKey === key ? 'selected' : ''}`}
                      onClick={() => selectExp(item)}
                    >
                      <strong style={{ fontSize: '0.9rem' }}>{item.roleEs}</strong>
                      <span
                        className="mono"
                        style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                      >
                        {item.organization} · {item.periodEs}
                      </span>
                    </button>
                    {onReorderExperience && (
                      <div className="admin-reorder-group">
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === 0}
                          aria-label={`Subir ${item.roleEs}`}
                          onClick={() => void onReorderExperience(idx, 'up')}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === experiences.length - 1}
                          aria-label={`Bajar ${item.roleEs}`}
                          onClick={() => void onReorderExperience(idx, 'down')}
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
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setExpMobileView('list')}
              >
                <ChevronLeft size={18} />
                Experiencia
              </button>
              <span className="mobile-back-title">
                {expKey === 'new' ? 'Nueva posición' : expDraft.roleEs || expDraft.organization}
              </span>
            </div>

            <form
              className="form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                try {
                  await onSaveExperience({
                    ...expDraft,
                    bulletsEs: bulletsEsText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                    bulletsEn: bulletsEnText
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  });
                } finally {
                  setBusy(false);
                }
              }}
            >
              <section className="admin-section-card">
                <h3 className="admin-section-title">Datos clave</h3>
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
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.9rem' }}>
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
              </section>

              <section className="admin-section-card">
                <h3 className="admin-section-title">Contenido · Español</h3>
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
                    <label>Periodo (ES)</label>
                    <input
                      className="input"
                      required
                      value={expDraft.periodEs}
                      onChange={(e) => setExpDraft({ ...expDraft, periodEs: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label>Logros (ES — 1 por línea)</label>
                  <textarea
                    className="textarea"
                    value={bulletsEsText}
                    onChange={(e) => setBulletsEsText(e.target.value)}
                  />
                </div>
              </section>

              <section className="admin-section-card">
                <h3 className="admin-section-title">Content · English</h3>
                <div className="form-row-2">
                  <div className="field">
                    <label>Role (EN)</label>
                    <input
                      className="input"
                      required
                      value={expDraft.roleEn}
                      onChange={(e) => setExpDraft({ ...expDraft, roleEn: e.target.value })}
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
                <div className="field">
                  <label>Highlights (EN — 1 per line)</label>
                  <textarea
                    className="textarea"
                    value={bulletsEnText}
                    onChange={(e) => setBulletsEnText(e.target.value)}
                  />
                </div>
              </section>

              {confirmDeleteExp && expKey !== 'new' ? (
                <div className="confirm-delete-bar" role="alert">
                  <span>¿Eliminar esta experiencia?</span>
                  <div className="confirm-delete-actions">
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
                          setBulletsEsText('');
                          setBulletsEnText('');
                          setConfirmDeleteExp(false);
                          setExpMobileView('list');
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
                      onClick={() => setConfirmDeleteExp(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="admin-sticky-actions">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={15} />
                    Guardar experiencia
                  </button>
                  {expKey !== 'new' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => setConfirmDeleteExp(true)}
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
      )}

      {subTab === 'education' && (
        <div className="admin-split" data-mobile-view={eduMobileView}>
          <div className="admin-panel admin-list-pane" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Programas</strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEduKey('new');
                  setEduDraft(emptyEdu(education.length + 1));
                  setConfirmDeleteEdu(false);
                  setEduMobileView('detail');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                <Plus size={15} />
                Nuevo
              </button>
            </div>
            <div className="admin-list">
              {education.map((item, idx) => {
                const key = item.id ?? String(item.sortOrder);
                return (
                  <div key={key} className="admin-reorder-row">
                    <button
                      type="button"
                      className={`admin-list-item ${eduKey === key ? 'selected' : ''}`}
                      onClick={() => selectEdu(item)}
                    >
                      <strong style={{ fontSize: '0.9rem' }}>{item.degreeEs}</strong>
                      <span
                        className="mono"
                        style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}
                      >
                        {item.yearEs}
                      </span>
                    </button>
                    {onReorderEducation && (
                      <div className="admin-reorder-group">
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === 0}
                          aria-label={`Subir ${item.degreeEs}`}
                          onClick={() => void onReorderEducation(idx, 'up')}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === education.length - 1}
                          aria-label={`Bajar ${item.degreeEs}`}
                          onClick={() => void onReorderEducation(idx, 'down')}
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
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setEduMobileView('list')}
              >
                <ChevronLeft size={18} />
                Educación
              </button>
              <span className="mobile-back-title">
                {eduKey === 'new' ? 'Nuevo programa' : eduDraft.degreeEs || eduDraft.institution}
              </span>
            </div>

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
              <section className="admin-section-card">
                <h3 className="admin-section-title">Programa</h3>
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
              </section>

              {confirmDeleteEdu && eduKey !== 'new' ? (
                <div className="confirm-delete-bar" role="alert">
                  <span>¿Eliminar este programa académico?</span>
                  <div className="confirm-delete-actions">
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
                          setConfirmDeleteEdu(false);
                          setEduMobileView('list');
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
                      onClick={() => setConfirmDeleteEdu(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="admin-sticky-actions">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={15} />
                    Guardar educación
                  </button>
                  {eduKey !== 'new' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => setConfirmDeleteEdu(true)}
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
      )}

      {subTab === 'skills' && (
        <div className="admin-split" data-mobile-view={skillMobileView}>
          <div className="admin-panel admin-list-pane" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Categorías de Stack</strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setSkillKey('new');
                  setSkillDraft(emptySkill(skillCategories.length + 1));
                  setSkillsText('');
                  setConfirmDeleteSkill(false);
                  setSkillMobileView('detail');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
              >
                <Plus size={15} />
                Nueva
              </button>
            </div>
            <div className="admin-list">
              {skillCategories.map((item, idx) => {
                const key = item.id ?? String(item.sortOrder);
                return (
                  <div key={key} className="admin-reorder-row">
                    <button
                      type="button"
                      className={`admin-list-item ${skillKey === key ? 'selected' : ''}`}
                      onClick={() => selectSkill(item)}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                          alignItems: 'center',
                        }}
                      >
                        <strong style={{ fontSize: '0.9rem' }}>{item.nameEs || item.nameEn}</strong>
                        <span className={`status-badge ${item.published ? 'live' : 'neutral'}`}>
                          {item.skills.length}
                        </span>
                      </div>
                      <span
                        className="mono"
                        style={{
                          fontSize: '0.74rem',
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.skills.slice(0, 4).join(', ')}
                      </span>
                    </button>
                    {onReorderSkills && (
                      <div className="admin-reorder-group">
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === 0}
                          aria-label={`Subir ${item.nameEs}`}
                          onClick={() => void onReorderSkills(idx, 'up')}
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="admin-reorder-btn"
                          disabled={busy || idx === skillCategories.length - 1}
                          aria-label={`Bajar ${item.nameEs}`}
                          onClick={() => void onReorderSkills(idx, 'down')}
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
              <button
                type="button"
                className="text-link-btn"
                onClick={() => setSkillMobileView('list')}
              >
                <ChevronLeft size={18} />
                Stack técnico
              </button>
              <span className="mobile-back-title">
                {skillKey === 'new' ? 'Nueva categoría' : skillDraft.nameEs || skillDraft.nameEn}
              </span>
            </div>

            <form
              className="form-grid"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                try {
                  const skills = skillsText
                    .split(/[,\n]/)
                    .map((s) => s.trim())
                    .filter(Boolean);
                  await onSaveSkillCategory({
                    ...skillDraft,
                    skills,
                  });
                } finally {
                  setBusy(false);
                }
              }}
            >
              <section className="admin-section-card">
                <h3 className="admin-section-title">Dominio tecnológico</h3>
                <div className="form-row-2">
                  <div className="field">
                    <label htmlFor="skill-name-es">Categoría (ES)</label>
                    <input
                      id="skill-name-es"
                      className="input"
                      required
                      value={skillDraft.nameEs}
                      onChange={(e) => setSkillDraft({ ...skillDraft, nameEs: e.target.value })}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="skill-name-en">Category (EN)</label>
                    <input
                      id="skill-name-en"
                      className="input"
                      required
                      value={skillDraft.nameEn}
                      onChange={(e) => setSkillDraft({ ...skillDraft, nameEn: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field">
                  <label htmlFor="skill-items">Tecnologías (separadas por coma o línea)</label>
                  <textarea
                    id="skill-items"
                    className="textarea mono"
                    style={{ minHeight: 112 }}
                    required
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="Python, FastAPI, Apache Kafka, PostgreSQL 17"
                  />
                </div>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: '0.9rem',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={skillDraft.published}
                    onChange={(e) => setSkillDraft({ ...skillDraft, published: e.target.checked })}
                  />
                  Publicado en la web
                </label>
              </section>

              {confirmDeleteSkill && skillKey !== 'new' ? (
                <div className="confirm-delete-bar" role="alert">
                  <span>¿Eliminar esta categoría de stack?</span>
                  <div className="confirm-delete-actions">
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onDeleteSkillCategory(skillDraft);
                          setSkillKey('new');
                          setSkillDraft(emptySkill(skillCategories.length));
                          setSkillsText('');
                          setConfirmDeleteSkill(false);
                          setSkillMobileView('list');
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
                      onClick={() => setConfirmDeleteSkill(false)}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="admin-sticky-actions">
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    <Save size={15} />
                    Guardar categoría
                  </button>
                  {skillKey !== 'new' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => setConfirmDeleteSkill(true)}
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
      )}
    </div>
  );
}
