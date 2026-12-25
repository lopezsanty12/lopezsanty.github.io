'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Briefcase,
  Database,
  FolderGit2,
  Inbox,
  Layers,
  LogOut,
  Moon,
  Sun,
  UserCircle,
} from 'lucide-react';
import { revalidatePortfolioAction } from '@/app/actions';
import BrandLogo from '@/components/BrandLogo';
import { getBackendClient } from '@/lib/backend-client';
import {
  educationToRow,
  experienceToRow,
  mapEducationRow,
  mapExperienceRow,
  mapMessageRow,
  mapProfileRow,
  mapProjectRow,
  mapServiceRow,
  profileToRow,
  projectToRow,
  serviceToRow,
  skillCategoryToRow,
} from '@/lib/backend-mappers';
import { PREVIEW_SAMPLE_MESSAGES } from '@/lib/seed-data';
import type {
  ContactMessageData,
  EducationData,
  ExperienceData,
  PortfolioData,
  ProjectData,
  ServiceData,
  SiteProfileData,
} from '@/lib/types';
import AdminAuthGate from './AdminAuthGate';
import MessagesTab from './MessagesTab';
import ProfileTab from './ProfileTab';
import ProjectsTab from './ProjectsTab';
import ServicesTab from './ServicesTab';
import TrajectoryTab from './TrajectoryTab';

type AdminTab = 'messages' | 'projects' | 'services' | 'trajectory' | 'profile';

interface AdminConsoleProps {
  initialSeed: PortfolioData;
  isAmplifyLive: boolean;
  isStorageLive: boolean;
}

function throwIfError(error: { message?: string } | null | undefined, fallback: string) {
  if (error) {
    throw new Error(error.message || fallback);
  }
}

export default function AdminConsole({
  initialSeed,
  isAmplifyLive,
  isStorageLive,
}: AdminConsoleProps) {
  const [session, setSession] = useState<{ email: string; isPreview: boolean } | null>(null);
  const [tab, setTab] = useState<AdminTab>('messages');
  const [toast, setToast] = useState<string>('');
  const [toastKind, setToastKind] = useState<'ok' | 'danger'>('ok');
  const [seeding, setSeeding] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('portfolio-theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
        document.documentElement.setAttribute('data-theme', saved);
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }
  }, []);

  const handleThemeToggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('portfolio-theme', next);
    } catch {
      // Ignore storage access errors.
    }
  };

  const [profile, setProfile] = useState<SiteProfileData>(initialSeed.profile);
  const [services, setServices] = useState<ServiceData[]>(initialSeed.services);
  const [projects, setProjects] = useState<ProjectData[]>(initialSeed.projects);
  const [experiences, setExperiences] = useState<ExperienceData[]>(initialSeed.experiences);
  const [education, setEducation] = useState<EducationData[]>(initialSeed.education);
  const [messages, setMessages] = useState<ContactMessageData[]>(PREVIEW_SAMPLE_MESSAGES);

  const notify = (msg: string, kind: 'ok' | 'danger' = 'ok') => {
    setToastKind(kind);
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadLiveRecords = useCallback(async () => {
    const client = getBackendClient();

    const [pRes, sRes, prRes, exRes, edRes, mRes] = await Promise.all([
      client.from('site_profile').select('*').limit(1),
      client.from('service_items').select('*').order('sort_order', { ascending: true }),
      client.from('project_items').select('*').order('sort_order', { ascending: true }),
      client.from('experience_items').select('*').order('sort_order', { ascending: true }),
      client.from('education_items').select('*').order('sort_order', { ascending: true }),
      client.from('contact_messages').select('*').order('created_at', { ascending: false }),
    ]);

    throwIfError(pRes.error, 'Error leyendo site_profile.');
    throwIfError(sRes.error, 'Error leyendo service_items.');
    throwIfError(prRes.error, 'Error leyendo project_items.');
    throwIfError(exRes.error, 'Error leyendo experience_items.');
    throwIfError(edRes.error, 'Error leyendo education_items.');
    throwIfError(mRes.error, 'Error leyendo contact_messages.');

    const rp = Array.isArray(pRes.data) ? (pRes.data[0] as Record<string, unknown> | undefined) : undefined;
    if (rp) {
      setProfile(mapProfileRow(rp));
    }

    if (Array.isArray(sRes.data)) {
      setServices(
        sRes.data
          .map((item) => mapServiceRow(item as Record<string, unknown>))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(prRes.data)) {
      setProjects(
        prRes.data
          .map((item) => mapProjectRow(item as Record<string, unknown>))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(exRes.data)) {
      setExperiences(
        exRes.data
          .map((item) => mapExperienceRow(item as Record<string, unknown>))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(edRes.data)) {
      setEducation(
        edRes.data
          .map((item) => mapEducationRow(item as Record<string, unknown>))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(mRes.data)) {
      setMessages(
        mRes.data
          .map((item) => mapMessageRow(item as Record<string, unknown>))
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      );
    }
  }, []);

  useEffect(() => {
    if (session && !session.isPreview && isAmplifyLive) {
      loadLiveRecords().catch((err) => {
        console.error('[admin] Failed loading Amplify Gen 3 data:', err);
        notify('Error cargando registros desde PostgreSQL 17.', 'danger');
      });
    }
  }, [session, isAmplifyLive, loadLiveRecords]);

  if (!session) {
    return <AdminAuthGate isAmplifyLive={isAmplifyLive} onAuthenticated={setSession} />;
  }

  const handleSeedCV = async () => {
    if (session.isPreview) {
      notify('Vista previa local: los datos del CV 2026 ya están cargados en memoria.');
      return;
    }
    setSeeding(true);
    try {
      const client = getBackendClient();
      let createdCount = 0;

      const existingProfile = await client.from('site_profile').select('id').limit(1);
      throwIfError(existingProfile.error, 'Error consultando site_profile.');
      if (!existingProfile.data?.length) {
        const res = await client.from('site_profile').insert(profileToRow(initialSeed.profile));
        throwIfError(res.error, 'Error insertando site_profile.');
        createdCount += 1;
      }

      const existingServices = await client.from('service_items').select('id').limit(1);
      throwIfError(existingServices.error, 'Error consultando service_items.');
      if (!existingServices.data?.length) {
        for (const item of initialSeed.services) {
          const res = await client.from('service_items').insert(serviceToRow(item));
          throwIfError(res.error, 'Error insertando service_items.');
          createdCount += 1;
        }
      }

      const existingProjects = await client.from('project_items').select('id').limit(1);
      throwIfError(existingProjects.error, 'Error consultando project_items.');
      if (!existingProjects.data?.length) {
        for (const item of initialSeed.projects) {
          const res = await client.from('project_items').insert(projectToRow(item));
          throwIfError(res.error, 'Error insertando project_items.');
          createdCount += 1;
        }
      }

      const existingExp = await client.from('experience_items').select('id').limit(1);
      throwIfError(existingExp.error, 'Error consultando experience_items.');
      if (!existingExp.data?.length) {
        for (const item of initialSeed.experiences) {
          const res = await client.from('experience_items').insert(experienceToRow(item));
          throwIfError(res.error, 'Error insertando experience_items.');
          createdCount += 1;
        }
      }

      const existingEdu = await client.from('education_items').select('id').limit(1);
      throwIfError(existingEdu.error, 'Error consultando education_items.');
      if (!existingEdu.data?.length) {
        for (const item of initialSeed.education) {
          const res = await client.from('education_items').insert(educationToRow(item));
          throwIfError(res.error, 'Error insertando education_items.');
          createdCount += 1;
        }
      }

      const existingSkills = await client.from('skill_categories').select('id').limit(1);
      throwIfError(existingSkills.error, 'Error consultando skill_categories.');
      if (!existingSkills.data?.length) {
        for (const item of initialSeed.skillCategories) {
          const res = await client.from('skill_categories').insert(skillCategoryToRow(item));
          throwIfError(res.error, 'Error insertando skill_categories.');
          createdCount += 1;
        }
      }

      await revalidatePortfolioAction();
      await loadLiveRecords();
      notify(`Seed completado (${createdCount} registros creados en tablas vacías).`);
    } catch (error) {
      console.error('[admin] Seed failed:', error);
      notify(error instanceof Error ? error.message : 'Error al ejecutar seed en PostgreSQL 17.', 'danger');
    } finally {
      setSeeding(false);
    }
  };

  const handleSignOut = async () => {
    if (!session.isPreview) {
      try {
        await getBackendClient().auth.signOut();
      } catch (err) {
        console.warn('[admin] Sign out warning:', err);
      }
    }
    setSession(null);
  };

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container admin-header-inner">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
            <Link href="/" className="btn btn-ghost btn-sm">
              <ArrowLeft size={14} />
              Sitio público
            </Link>
            <div className="admin-brand-row">
              <BrandLogo height={22} className="brand-logo-svg" />
              <strong>Consola Admin</strong>
            </div>
            <span className={`status-badge ${session.isPreview ? 'preview' : 'live'}`}>
              {session.isPreview ? 'VISTA PREVIA LOCAL' : 'POSTGRES 17 · LIVE'}
            </span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {session.email}
            </span>
            <button
              type="button"
              id="admin-theme-toggle-btn"
              className="icon-btn"
              onClick={handleThemeToggle}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button
              type="button"
              id="admin-seed-btn"
              className="btn btn-secondary btn-sm"
              onClick={handleSeedCV}
              disabled={seeding}
            >
              <Database size={14} />
              {seeding ? 'Importando...' : 'Importar CV 2026 (Seed)'}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
              <LogOut size={14} />
              Salir
            </button>
          </div>
        </div>

        <div className="container">
          <div className="admin-tabs" role="tablist">
            {[
              { id: 'messages', label: `Mensajes (${messages.length})`, icon: <Inbox size={15} /> },
              { id: 'projects', label: 'Proyectos', icon: <FolderGit2 size={15} /> },
              { id: 'services', label: 'Servicios', icon: <Layers size={15} /> },
              { id: 'trajectory', label: 'Trayectoria', icon: <Briefcase size={15} /> },
              { id: 'profile', label: 'Perfil & CV', icon: <UserCircle size={15} /> },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`admin-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id as AdminTab)}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="container admin-body">
        {toast && (
          <div className={`alert ${toastKind === 'danger' ? 'alert-danger' : 'alert-ok'}`} style={{ marginBottom: 18 }} role="status">
            {toast}
          </div>
        )}

        {tab === 'messages' && (
          <MessagesTab
            messages={messages}
            onUpdate={async (msg, status, adminNotes) => {
              if (!session.isPreview && msg.id) {
                const { error } = await getBackendClient()
                  .from('contact_messages')
                  .update({ status, admin_notes: adminNotes })
                  .eq('id', msg.id);
                if (error) {
                  notify(error.message || 'No se pudo actualizar el mensaje.', 'danger');
                  return;
                }
              }
              setMessages((prev) =>
                prev.map((m) => (m.id === msg.id ? { ...m, status, adminNotes } : m))
              );
              notify('Estado del mensaje actualizado.');
            }}
            onDelete={async (msg) => {
              if (!session.isPreview && msg.id) {
                const { error } = await getBackendClient()
                  .from('contact_messages')
                  .delete()
                  .eq('id', msg.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar el mensaje.', 'danger');
                  return;
                }
              }
              setMessages((prev) => prev.filter((m) => m.id !== msg.id));
              notify('Mensaje eliminado.');
            }}
          />
        )}

        {tab === 'projects' && (
          <ProjectsTab
            projects={projects}
            isStorageLive={isStorageLive}
            isPreview={session.isPreview}
            onSave={async (project) => {
              if (session.isPreview) {
                setProjects((prev) => {
                  const key = project.id ?? project.slug;
                  const exists = prev.some((p) => (p.id ?? p.slug) === key);
                  return exists
                    ? prev.map((p) => ((p.id ?? p.slug) === key ? project : p))
                    : [...prev, { ...project, id: `preview-${Date.now()}` }];
                });
                notify('Proyecto guardado en vista previa local.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = projectToRow(project);
                const res = project.id
                  ? await client.from('project_items').update(row).eq('id', project.id)
                  : await client.from('project_items').insert(row);
                throwIfError(res.error, 'No se pudo guardar el proyecto en PostgreSQL 17.');
                await revalidatePortfolioAction();
                await loadLiveRecords();
                notify('Proyecto guardado y caché revalidada.');
              } catch (error) {
                notify(error instanceof Error ? error.message : 'Error guardando proyecto.', 'danger');
                throw error;
              }
            }}
            onDelete={async (project) => {
              if (!session.isPreview && project.id) {
                const { error } = await getBackendClient()
                  .from('project_items')
                  .delete()
                  .eq('id', project.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar el proyecto.', 'danger');
                  return;
                }
                await revalidatePortfolioAction();
                await loadLiveRecords();
              } else {
                setProjects((prev) => prev.filter((p) => (p.id ?? p.slug) !== (project.id ?? project.slug)));
              }
              notify('Proyecto eliminado.');
            }}
          />
        )}

        {tab === 'services' && (
          <ServicesTab
            services={services}
            onSave={async (service) => {
              if (session.isPreview) {
                setServices((prev) => {
                  const key = service.id ?? service.slug;
                  const exists = prev.some((s) => (s.id ?? s.slug) === key);
                  return exists
                    ? prev.map((s) => ((s.id ?? s.slug) === key ? service : s))
                    : [...prev, { ...service, id: `preview-${Date.now()}` }];
                });
                notify('Servicio guardado en vista previa local.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = serviceToRow(service);
                const res = service.id
                  ? await client.from('service_items').update(row).eq('id', service.id)
                  : await client.from('service_items').insert(row);
                throwIfError(res.error, 'No se pudo guardar el servicio en PostgreSQL 17.');
                await revalidatePortfolioAction();
                await loadLiveRecords();
                notify('Servicio guardado y caché revalidada.');
              } catch (error) {
                notify(error instanceof Error ? error.message : 'Error guardando servicio.', 'danger');
                throw error;
              }
            }}
            onDelete={async (service) => {
              if (!session.isPreview && service.id) {
                const { error } = await getBackendClient()
                  .from('service_items')
                  .delete()
                  .eq('id', service.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar el servicio.', 'danger');
                  return;
                }
                await revalidatePortfolioAction();
                await loadLiveRecords();
              } else {
                setServices((prev) => prev.filter((s) => (s.id ?? s.slug) !== (service.id ?? service.slug)));
              }
              notify('Servicio eliminado.');
            }}
          />
        )}

        {tab === 'trajectory' && (
          <TrajectoryTab
            experiences={experiences}
            education={education}
            onSaveExperience={async (item) => {
              if (session.isPreview) {
                setExperiences((prev) => {
                  const exists = prev.some((e) => (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder));
                  return exists
                    ? prev.map((e) => ((e.id ?? e.sortOrder) === (item.id ?? item.sortOrder) ? item : e))
                    : [...prev, { ...item, id: `preview-${Date.now()}` }];
                });
                notify('Experiencia guardada en vista previa.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = experienceToRow(item);
                const res = item.id
                  ? await client.from('experience_items').update(row).eq('id', item.id)
                  : await client.from('experience_items').insert(row);
                throwIfError(res.error, 'No se pudo guardar la experiencia.');
                await revalidatePortfolioAction();
                await loadLiveRecords();
                notify('Experiencia actualizada.');
              } catch (error) {
                notify(error instanceof Error ? error.message : 'Error guardando experiencia.', 'danger');
                throw error;
              }
            }}
            onDeleteExperience={async (item) => {
              if (!session.isPreview && item.id) {
                const { error } = await getBackendClient()
                  .from('experience_items')
                  .delete()
                  .eq('id', item.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar la experiencia.', 'danger');
                  return;
                }
                await revalidatePortfolioAction();
                await loadLiveRecords();
              } else {
                setExperiences((prev) => prev.filter((e) => (e.id ?? e.sortOrder) !== (item.id ?? item.sortOrder)));
              }
              notify('Experiencia eliminada.');
            }}
            onSaveEducation={async (item) => {
              if (session.isPreview) {
                setEducation((prev) => {
                  const exists = prev.some((e) => (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder));
                  return exists
                    ? prev.map((e) => ((e.id ?? e.sortOrder) === (item.id ?? item.sortOrder) ? item : e))
                    : [...prev, { ...item, id: `preview-${Date.now()}` }];
                });
                notify('Educación guardada en vista previa.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = educationToRow(item);
                const res = item.id
                  ? await client.from('education_items').update(row).eq('id', item.id)
                  : await client.from('education_items').insert(row);
                throwIfError(res.error, 'No se pudo guardar la educación.');
                await revalidatePortfolioAction();
                await loadLiveRecords();
                notify('Educación actualizada.');
              } catch (error) {
                notify(error instanceof Error ? error.message : 'Error guardando educación.', 'danger');
                throw error;
              }
            }}
            onDeleteEducation={async (item) => {
              if (!session.isPreview && item.id) {
                const { error } = await getBackendClient()
                  .from('education_items')
                  .delete()
                  .eq('id', item.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar la educación.', 'danger');
                  return;
                }
                await revalidatePortfolioAction();
                await loadLiveRecords();
              } else {
                setEducation((prev) => prev.filter((e) => (e.id ?? e.sortOrder) !== (item.id ?? item.sortOrder)));
              }
              notify('Educación eliminada.');
            }}
          />
        )}

        {tab === 'profile' && (
          <ProfileTab
            profile={profile}
            isStorageLive={isStorageLive}
            isPreview={session.isPreview}
            onSave={async (updated) => {
              if (session.isPreview) {
                setProfile(updated);
                notify('Perfil guardado en vista previa local.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = profileToRow(updated);
                const res = updated.id
                  ? await client.from('site_profile').update(row).eq('id', updated.id)
                  : await client.from('site_profile').insert(row);
                throwIfError(res.error, 'No se pudo guardar el perfil en PostgreSQL 17.');
                await revalidatePortfolioAction();
                await loadLiveRecords();
                notify('Perfil guardado y caché revalidada.');
              } catch (error) {
                notify(error instanceof Error ? error.message : 'Error guardando perfil.', 'danger');
                throw error;
              }
            }}
          />
        )}
      </main>
    </div>
  );
}
