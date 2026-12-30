'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Briefcase,
  FolderGit2,
  Inbox,
  Layers,
  LogOut,
  Moon,
  Sun,
  UserCircle,
  X,
} from 'lucide-react';
import { revalidatePortfolioAction } from '@/app/actions';
import BrandLogo from '@/components/BrandLogo';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { swapSortOrder } from '@/lib/admin-utils';
import { getBackendClient, setAdminSessionHint } from '@/lib/backend-client';
import {
  educationToRow,
  experienceToRow,
  mapEducationRow,
  mapExperienceRow,
  mapMessageRow,
  mapProfileRow,
  mapProjectRow,
  mapServiceRow,
  mapSkillCategoryRow,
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
  SkillCategoryData,
  Theme,
} from '@/lib/types';
import AdminAuthGate from './AdminAuthGate';
import MessagesTab from './MessagesTab';
import ProfileTab from './ProfileTab';
import ProjectsTab from './ProjectsTab';
import ServicesTab from './ServicesTab';
import TrajectoryTab from './TrajectoryTab';

type AdminTab = 'messages' | 'projects' | 'services' | 'trajectory' | 'profile';

const THEMES = ['dark', 'light'] as const;
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;

interface AdminConsoleProps {
  initialSeed: PortfolioData;
  isAmplifyLive: boolean;
  isStorageLive: boolean;
  isLeadNotifyLive: boolean;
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
  isLeadNotifyLive,
}: AdminConsoleProps) {
  const [session, setSession] = useState<{ email: string; isPreview: boolean } | null>(null);
  const [lockNotice, setLockNotice] = useState<string>('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState<boolean>(false);
  const [tab, setTab] = useState<AdminTab>('messages');
  const [toast, setToast] = useState<string>('');
  const [toastKind, setToastKind] = useState<'ok' | 'danger'>('ok');
  const [theme, setTheme, themeHydrated] = useLocalStorage<Theme>(
    'portfolio-theme',
    'dark',
    THEMES
  );
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!themeHydrated) return;
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme, themeHydrated]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleThemeToggle = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const [profile, setProfile] = useState<SiteProfileData>(initialSeed.profile);
  const [services, setServices] = useState<ServiceData[]>(initialSeed.services);
  const [projects, setProjects] = useState<ProjectData[]>(initialSeed.projects);
  const [experiences, setExperiences] = useState<ExperienceData[]>(initialSeed.experiences);
  const [education, setEducation] = useState<EducationData[]>(initialSeed.education);
  const [skillCategories, setSkillCategories] = useState<SkillCategoryData[]>(
    initialSeed.skillCategories
  );
  const [messages, setMessages] = useState<ContactMessageData[]>(PREVIEW_SAMPLE_MESSAGES);

  const notify = useCallback((msg: string, kind: 'ok' | 'danger' = 'ok') => {
    setToastKind(kind);
    setToast(msg);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToast(''), 4000);
  }, []);

  const revalidateWithSession = useCallback(async () => {
    let token: string | undefined;
    try {
      const { data } = await getBackendClient().auth.getSession();
      token = data.session?.access_token;
    } catch {
      // Fallback to cookie-based verification in the server action.
    }
    const result = await revalidatePortfolioAction(token);
    if (!result.ok) {
      notify('Cambios guardados en BD, pero no se pudo revalidar caché.', 'danger');
    }
  }, [notify]);

  const loadLiveRecords = useCallback(async () => {
    const client = getBackendClient();

    const [pRes, sRes, prRes, exRes, edRes, skRes, mRes] = await Promise.all([
      client.from('site_profile').select('*').limit(1),
      client.from('service_items').select('*').order('sort_order', { ascending: true }),
      client.from('project_items').select('*').order('sort_order', { ascending: true }),
      client.from('experience_items').select('*').order('sort_order', { ascending: true }),
      client.from('education_items').select('*').order('sort_order', { ascending: true }),
      client.from('skill_categories').select('*').order('sort_order', { ascending: true }),
      client.from('contact_messages').select('*').order('created_at', { ascending: false }),
    ]);

    throwIfError(pRes.error, 'Error leyendo site_profile.');
    throwIfError(sRes.error, 'Error leyendo service_items.');
    throwIfError(prRes.error, 'Error leyendo project_items.');
    throwIfError(exRes.error, 'Error leyendo experience_items.');
    throwIfError(edRes.error, 'Error leyendo education_items.');
    throwIfError(skRes.error, 'Error leyendo skill_categories.');
    throwIfError(mRes.error, 'Error leyendo contact_messages.');

    const rp = Array.isArray(pRes.data)
      ? (pRes.data[0] as Record<string, unknown> | undefined)
      : undefined;
    if (rp) {
      setProfile(mapProfileRow(rp));
    }

    if (Array.isArray(sRes.data)) {
      setServices(
        (sRes.data as Record<string, unknown>[])
          .map((item) => mapServiceRow(item))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(prRes.data)) {
      setProjects(
        (prRes.data as Record<string, unknown>[])
          .map((item) => mapProjectRow(item))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(exRes.data)) {
      setExperiences(
        (exRes.data as Record<string, unknown>[])
          .map((item) => mapExperienceRow(item))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(edRes.data)) {
      setEducation(
        (edRes.data as Record<string, unknown>[])
          .map((item) => mapEducationRow(item))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(skRes.data)) {
      setSkillCategories(
        (skRes.data as Record<string, unknown>[])
          .map((item) => mapSkillCategoryRow(item))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (Array.isArray(mRes.data)) {
      setMessages(
        (mRes.data as Record<string, unknown>[])
          .map((item) => mapMessageRow(item))
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      );
    }
  }, []);

  const handleSignOut = useCallback(
    async (reason?: string) => {
      if (session && !session.isPreview) {
        try {
          await getBackendClient().auth.signOut();
        } catch (err) {
          console.warn('[admin] Sign out warning:', err);
        }
      }
      setAdminSessionHint(false);
      setTwoFactorEnabled(false);
      setLockNotice(reason ?? '');
      setSession(null);
    },
    [session]
  );

  // Load live PostgreSQL records and 2FA posture once authenticated.
  useEffect(() => {
    if (!session || session.isPreview || !isAmplifyLive) {
      return;
    }

    let active = true;
    loadLiveRecords().catch((err) => {
      console.error('[admin] Failed loading Amplify Gen 3 data:', err);
      notify('Error cargando registros desde PostgreSQL 17.', 'danger');
    });

    getBackendClient()
      .auth.getSession()
      .then(({ data }) => {
        if (active && data.session?.user) {
          setTwoFactorEnabled(Boolean(data.session.user.twoFactorEnabled));
        }
      })
      .catch(() => {
        // Ignore transient session lookup warning.
      });

    return () => {
      active = false;
    };
  }, [session, isAmplifyLive, loadLiveRecords, notify]);

  // 30-minute inactivity auto-lock for live admin sessions.
  useEffect(() => {
    if (!session || session.isPreview) {
      return;
    }

    let idleTimer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        void handleSignOut('Sesión cerrada automáticamente tras 30 minutos de inactividad.');
      }, IDLE_TIMEOUT_MS);
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    for (const eventName of events) {
      window.addEventListener(eventName, resetTimer, { passive: true });
    }
    resetTimer();

    return () => {
      clearTimeout(idleTimer);
      for (const eventName of events) {
        window.removeEventListener(eventName, resetTimer);
      }
    };
  }, [session, handleSignOut]);

  if (!session) {
    return (
      <AdminAuthGate
        isAmplifyLive={isAmplifyLive}
        notice={lockNotice}
        onAuthenticated={(nextSession) => {
          setLockNotice('');
          setSession(nextSession);
        }}
      />
    );
  }

  async function persistSwap<T extends { id?: string; sortOrder: number }>(
    table: string,
    items: T[],
    index: number,
    direction: 'up' | 'down',
    setItems: (next: T[]) => void,
    label: string
  ) {
    const result = swapSortOrder(items, index, direction);
    if (!result) return;
    setItems(result.next);

    if (session?.isPreview) {
      notify(`Orden de ${label} actualizado (vista previa).`);
      return;
    }

    try {
      const client = getBackendClient();
      const [first, second] = result.swapped;
      const updates = [first, second]
        .filter((item) => Boolean(item.id))
        .map((item) =>
          client
            .from(table)
            .update({ sort_order: item.sortOrder, updated_at: new Date().toISOString() })
            .eq('id', item.id as string)
        );
      const responses = await Promise.all(updates);
      for (const res of responses) {
        throwIfError(res.error, `No se pudo actualizar el orden de ${label}.`);
      }
      await revalidateWithSession();
      notify(`Orden de ${label} actualizado.`);
    } catch (error) {
      setItems(items);
      notify(error instanceof Error ? error.message : `Error reordenando ${label}.`, 'danger');
    }
  }

  const unreadCount = messages.filter((item) => item.status === 'NEW').length;
  const showTwoFactorWarn = !session.isPreview && isAmplifyLive && !twoFactorEnabled;

  const navItems: Array<{
    id: AdminTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
    warn?: boolean;
  }> = [
    {
      id: 'messages',
      label: `Mensajes (${messages.length})`,
      shortLabel: 'Mensajes',
      icon: <Inbox size={18} />,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      id: 'projects',
      label: 'Proyectos',
      shortLabel: 'Proyectos',
      icon: <FolderGit2 size={18} />,
    },
    {
      id: 'services',
      label: 'Servicios',
      shortLabel: 'Servicios',
      icon: <Layers size={18} />,
    },
    {
      id: 'trajectory',
      label: 'Trayectoria & Stack',
      shortLabel: 'Trayec.',
      icon: <Briefcase size={18} />,
    },
    {
      id: 'profile',
      label: 'Perfil & Seguridad',
      shortLabel: 'Perfil',
      icon: <UserCircle size={18} />,
      warn: showTwoFactorWarn,
    },
  ];

  const activeNavLabel = navItems.find((item) => item.id === tab)?.shortLabel ?? 'Admin';

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="container admin-header-inner">
          <div className="admin-header-left">
            <Link href="/" className="btn btn-ghost btn-sm admin-desktop-only">
              <ArrowLeft size={14} />
              Sitio público
            </Link>
            <div className="admin-brand-row">
              <BrandLogo height={20} className="brand-logo-svg" />
              <strong className="admin-brand-title admin-desktop-title">Consola Admin</strong>
              <strong className="admin-brand-title admin-mobile-title">{activeNavLabel}</strong>
              <span
                className={`admin-live-dot ${session.isPreview ? 'preview' : 'live'}`}
                title={session.isPreview ? 'Vista previa local' : 'PostgreSQL 17 en vivo'}
                aria-label={session.isPreview ? 'Vista previa local' : 'PostgreSQL 17 en vivo'}
              />
            </div>
            <span
              className={`status-badge admin-desktop-only ${session.isPreview ? 'preview' : 'live'}`}
            >
              {session.isPreview ? 'VISTA PREVIA LOCAL' : 'POSTGRES 17 · LIVE'}
            </span>
          </div>

          <div className="admin-header-actions">
            <span className="admin-header-email mono">{session.email}</span>
            <Link
              href="/"
              className="admin-mobile-action-btn"
              aria-label="Ir al sitio público"
              title="Sitio público"
            >
              <ArrowLeft size={17} />
            </Link>
            <button
              type="button"
              id="admin-theme-toggle-btn"
              className="icon-btn"
              style={{ width: 40, height: 40 }}
              onClick={handleThemeToggle}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm admin-desktop-only"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={14} />
              Cerrar sesión
            </button>
            <button
              type="button"
              className="admin-mobile-action-btn"
              onClick={() => void handleSignOut()}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>

        <div className="container">
          <div className="admin-tabs" role="tablist" aria-label="Secciones de administración">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`admin-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && <span className="admin-tab-badge">{item.badge}</span>}
                {item.warn && (
                  <span
                    className="admin-tab-warn-dot"
                    title="2FA pendiente de activar"
                    aria-label="2FA pendiente de activar"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="container admin-body">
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
            onAutoRead={async (msg) => {
              if (msg.status !== 'NEW') return;
              if (!session.isPreview && msg.id) {
                const { error } = await getBackendClient()
                  .from('contact_messages')
                  .update({ status: 'READ' })
                  .eq('id', msg.id);
                if (error) return;
              }
              setMessages((prev) =>
                prev.map((m) => (m.id === msg.id ? { ...m, status: 'READ' } : m))
              );
            }}
            onMarkAllRead={async () => {
              const unreadIds = messages
                .filter((m) => m.status === 'NEW' && m.id)
                .map((m) => m.id as string);
              if (unreadIds.length === 0) return;
              if (!session.isPreview) {
                const client = getBackendClient();
                const { error } = await client
                  .from('contact_messages')
                  .update({ status: 'READ' })
                  .eq('status', 'NEW');
                if (error) {
                  notify(error.message || 'No se pudieron marcar como leídos.', 'danger');
                  return;
                }
              }
              setMessages((prev) =>
                prev.map((m) => (m.status === 'NEW' ? { ...m, status: 'READ' } : m))
              );
              notify('Todos los mensajes nuevos marcados como leídos.');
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
            onReorder={(index, direction) =>
              persistSwap('project_items', projects, index, direction, setProjects, 'proyectos')
            }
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
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Proyecto guardado y caché revalidada.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando proyecto.',
                  'danger'
                );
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
                await revalidateWithSession();
                await loadLiveRecords();
              } else {
                setProjects((prev) =>
                  prev.filter((p) => (p.id ?? p.slug) !== (project.id ?? project.slug))
                );
              }
              notify('Proyecto eliminado.');
            }}
          />
        )}

        {tab === 'services' && (
          <ServicesTab
            services={services}
            onReorder={(index, direction) =>
              persistSwap('service_items', services, index, direction, setServices, 'servicios')
            }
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
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Servicio guardado y caché revalidada.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando servicio.',
                  'danger'
                );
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
                await revalidateWithSession();
                await loadLiveRecords();
              } else {
                setServices((prev) =>
                  prev.filter((s) => (s.id ?? s.slug) !== (service.id ?? service.slug))
                );
              }
              notify('Servicio eliminado.');
            }}
          />
        )}

        {tab === 'trajectory' && (
          <TrajectoryTab
            experiences={experiences}
            education={education}
            skillCategories={skillCategories}
            onReorderExperience={(index, direction) =>
              persistSwap(
                'experience_items',
                experiences,
                index,
                direction,
                setExperiences,
                'experiencia'
              )
            }
            onReorderEducation={(index, direction) =>
              persistSwap('education_items', education, index, direction, setEducation, 'educación')
            }
            onReorderSkills={(index, direction) =>
              persistSwap(
                'skill_categories',
                skillCategories,
                index,
                direction,
                setSkillCategories,
                'stack técnico'
              )
            }
            onSaveExperience={async (item) => {
              if (session.isPreview) {
                setExperiences((prev) => {
                  const exists = prev.some(
                    (e) => (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder)
                  );
                  return exists
                    ? prev.map((e) =>
                        (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder) ? item : e
                      )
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
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Experiencia actualizada.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando experiencia.',
                  'danger'
                );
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
                await revalidateWithSession();
                await loadLiveRecords();
              } else {
                setExperiences((prev) =>
                  prev.filter((e) => (e.id ?? e.sortOrder) !== (item.id ?? item.sortOrder))
                );
              }
              notify('Experiencia eliminada.');
            }}
            onSaveEducation={async (item) => {
              if (session.isPreview) {
                setEducation((prev) => {
                  const exists = prev.some(
                    (e) => (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder)
                  );
                  return exists
                    ? prev.map((e) =>
                        (e.id ?? e.sortOrder) === (item.id ?? item.sortOrder) ? item : e
                      )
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
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Educación actualizada.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando educación.',
                  'danger'
                );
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
                await revalidateWithSession();
                await loadLiveRecords();
              } else {
                setEducation((prev) =>
                  prev.filter((e) => (e.id ?? e.sortOrder) !== (item.id ?? item.sortOrder))
                );
              }
              notify('Educación eliminada.');
            }}
            onSaveSkillCategory={async (item) => {
              if (session.isPreview) {
                setSkillCategories((prev) => {
                  const exists = prev.some(
                    (s) => (s.id ?? s.sortOrder) === (item.id ?? item.sortOrder)
                  );
                  return exists
                    ? prev.map((s) =>
                        (s.id ?? s.sortOrder) === (item.id ?? item.sortOrder) ? item : s
                      )
                    : [...prev, { ...item, id: `preview-${Date.now()}` }];
                });
                notify('Categoría de stack guardada en vista previa.');
                return;
              }
              try {
                const client = getBackendClient();
                const row = skillCategoryToRow(item);
                const res = item.id
                  ? await client.from('skill_categories').update(row).eq('id', item.id)
                  : await client.from('skill_categories').insert(row);
                throwIfError(res.error, 'No se pudo guardar la categoría de stack.');
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Stack técnico actualizado.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando stack técnico.',
                  'danger'
                );
                throw error;
              }
            }}
            onDeleteSkillCategory={async (item) => {
              if (!session.isPreview && item.id) {
                const { error } = await getBackendClient()
                  .from('skill_categories')
                  .delete()
                  .eq('id', item.id);
                if (error) {
                  notify(error.message || 'No se pudo eliminar la categoría de stack.', 'danger');
                  return;
                }
                await revalidateWithSession();
                await loadLiveRecords();
              } else {
                setSkillCategories((prev) =>
                  prev.filter((s) => (s.id ?? s.sortOrder) !== (item.id ?? item.sortOrder))
                );
              }
              notify('Categoría de stack eliminada.');
            }}
          />
        )}

        {tab === 'profile' && (
          <ProfileTab
            profile={profile}
            isAmplifyLive={isAmplifyLive}
            isStorageLive={isStorageLive}
            isLeadNotifyLive={isLeadNotifyLive}
            isPreview={session.isPreview}
            onTwoFactorChange={setTwoFactorEnabled}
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
                await revalidateWithSession();
                await loadLiveRecords();
                notify('Perfil guardado y caché revalidada.');
              } catch (error) {
                notify(
                  error instanceof Error ? error.message : 'Error guardando perfil.',
                  'danger'
                );
                throw error;
              }
            }}
          />
        )}
      </main>

      <nav className="admin-bottom-nav" aria-label="Navegación móvil del panel">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`admin-bottom-item ${tab === item.id ? 'active' : ''}`}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => {
              setTab(item.id);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          >
            {item.icon}
            <span className="admin-bottom-item-label">{item.shortLabel}</span>
            {item.badge !== undefined && <span className="admin-bottom-badge">{item.badge}</span>}
            {item.warn && (
              <span
                className="admin-bottom-warn-dot"
                title="2FA pendiente de activar"
                aria-label="2FA pendiente de activar"
              />
            )}
          </button>
        ))}
      </nav>

      {toast && (
        <div className="admin-toast-wrap" role="status" aria-live="polite">
          <div
            className={`alert admin-toast-floating ${
              toastKind === 'danger' ? 'alert-danger' : 'alert-ok'
            }`}
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={() => setToast('')}
              aria-label="Cerrar aviso"
              style={{
                background: 'none',
                border: 0,
                color: 'inherit',
                cursor: 'pointer',
                display: 'inline-flex',
                padding: 2,
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
