'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { signOut } from 'aws-amplify/auth';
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
import { getAdminDataClient } from '@/lib/amplify-client';
import { PREVIEW_SAMPLE_MESSAGES } from '@/lib/seed-data';
import type {
  ContactMessageData,
  EducationData,
  ExperienceData,
  MessageStatus,
  PortfolioData,
  ProjectCategory,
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

function asStrArray(arr: Array<string | null> | null | undefined): string[] {
  return (arr ?? []).filter((x): x is string => typeof x === 'string');
}

function asCategory(val: string | null | undefined): ProjectCategory {
  if (val === 'DATA_AI' || val === 'CLOUD_DEVOPS' || val === 'FULLSTACK') return val;
  return 'FULLSTACK';
}

function asStatus(val: string | null | undefined): MessageStatus {
  if (val === 'NEW' || val === 'READ' || val === 'REPLIED' || val === 'ARCHIVED') return val;
  return 'NEW';
}

export default function AdminConsole({
  initialSeed,
  isAmplifyLive,
  isStorageLive,
}: AdminConsoleProps) {
  const [session, setSession] = useState<{ email: string; isPreview: boolean } | null>(null);
  const [tab, setTab] = useState<AdminTab>('messages');
  const [toast, setToast] = useState<string>('');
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

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const loadLiveRecords = useCallback(async () => {
    const client = getAdminDataClient();
    const authOpts = { authMode: 'userPool' as const };

    const [pRes, sRes, prRes, exRes, edRes, mRes] = await Promise.all([
      client.models.SiteProfile.list(authOpts),
      client.models.ServiceItem.list(authOpts),
      client.models.ProjectItem.list(authOpts),
      client.models.ExperienceItem.list(authOpts),
      client.models.EducationItem.list(authOpts),
      client.models.ContactMessage.list(authOpts),
    ]);

    const rp = pRes.data?.[0];
    if (rp) {
      setProfile({
        id: rp.id,
        profileKey: rp.profileKey,
        fullName: rp.fullName,
        headlineEs: rp.headlineEs,
        headlineEn: rp.headlineEn,
        subheadlineEs: rp.subheadlineEs,
        subheadlineEn: rp.subheadlineEn,
        bioEs: rp.bioEs,
        bioEn: rp.bioEn,
        locationEs: rp.locationEs,
        locationEn: rp.locationEn,
        email: rp.email,
        githubUrl: rp.githubUrl,
        linkedinUrl: rp.linkedinUrl,
        domain: rp.domain,
        availabilityEs: rp.availabilityEs,
        availabilityEn: rp.availabilityEn,
        currentRoleEs: rp.currentRoleEs,
        currentRoleEn: rp.currentRoleEn,
        cvStoragePath: rp.cvStoragePath ?? '',
        cvFileName: rp.cvFileName ?? 'CV-Santiago-Lopez-2026.pdf',
        avatarStoragePath: rp.avatarStoragePath ?? '/assets/profile.png',
      });
    }

    if (sRes.data) {
      setServices(
        sRes.data
          .map((item) => ({
            id: item.id,
            slug: item.slug,
            sortOrder: item.sortOrder,
            iconKey: item.iconKey,
            titleEs: item.titleEs,
            titleEn: item.titleEn,
            descriptionEs: item.descriptionEs,
            descriptionEn: item.descriptionEn,
            highlightsEs: asStrArray(item.highlightsEs),
            highlightsEn: asStrArray(item.highlightsEn),
            published: item.published !== false,
          }))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (prRes.data) {
      setProjects(
        prRes.data
          .map((item) => ({
            id: item.id,
            slug: item.slug,
            sortOrder: item.sortOrder,
            category: asCategory(item.category),
            year: item.year,
            titleEs: item.titleEs,
            titleEn: item.titleEn,
            summaryEs: item.summaryEs,
            summaryEn: item.summaryEn,
            challengeEs: item.challengeEs,
            challengeEn: item.challengeEn,
            architectureEs: item.architectureEs,
            architectureEn: item.architectureEn,
            impactEs: item.impactEs,
            impactEn: item.impactEn,
            tags: asStrArray(item.tags),
            coverImagePath: item.coverImagePath ?? '/assets/project-web-infra.jpg',
            repoUrl: item.repoUrl ?? '',
            liveUrl: item.liveUrl ?? '',
            featured: Boolean(item.featured),
            published: item.published !== false,
          }))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (exRes.data) {
      setExperiences(
        exRes.data
          .map((item) => ({
            id: item.id,
            sortOrder: item.sortOrder,
            roleEs: item.roleEs,
            roleEn: item.roleEn,
            organization: item.organization,
            location: item.location,
            periodEs: item.periodEs,
            periodEn: item.periodEn,
            bulletsEs: asStrArray(item.bulletsEs),
            bulletsEn: asStrArray(item.bulletsEn),
            current: Boolean(item.current),
            published: item.published !== false,
          }))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (edRes.data) {
      setEducation(
        edRes.data
          .map((item) => ({
            id: item.id,
            sortOrder: item.sortOrder,
            degreeEs: item.degreeEs,
            degreeEn: item.degreeEn,
            institution: item.institution,
            yearEs: item.yearEs,
            yearEn: item.yearEn,
            distinctionEs: item.distinctionEs ?? '',
            distinctionEn: item.distinctionEn ?? '',
            published: item.published !== false,
          }))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    }

    if (mRes.data) {
      setMessages(
        mRes.data
          .map((item) => ({
            id: item.id,
            name: item.name,
            email: item.email,
            organization: item.organization ?? '',
            serviceInterest: item.serviceInterest ?? '',
            message: item.message,
            locale: item.locale ?? 'es',
            status: asStatus(item.status),
            adminNotes: item.adminNotes ?? '',
            createdAt: item.createdAt,
          }))
          .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      );
    }
  }, []);

  useEffect(() => {
    if (session && !session.isPreview && isAmplifyLive) {
      loadLiveRecords().catch((err) => {
        console.error('[admin] Failed loading Amplify data:', err);
        notify('Error cargando registros desde DynamoDB.');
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
      const client = getAdminDataClient();
      const authOpts = { authMode: 'userPool' as const };
      let createdCount = 0;

      const existingProfile = await client.models.SiteProfile.list(authOpts);
      if (!existingProfile.data?.length) {
        await client.models.SiteProfile.create({ ...initialSeed.profile }, authOpts);
        createdCount += 1;
      }

      const existingServices = await client.models.ServiceItem.list(authOpts);
      if (!existingServices.data?.length) {
        for (const item of initialSeed.services) {
          await client.models.ServiceItem.create({ ...item }, authOpts);
          createdCount += 1;
        }
      }

      const existingProjects = await client.models.ProjectItem.list(authOpts);
      if (!existingProjects.data?.length) {
        for (const item of initialSeed.projects) {
          await client.models.ProjectItem.create({ ...item }, authOpts);
          createdCount += 1;
        }
      }

      const existingExp = await client.models.ExperienceItem.list(authOpts);
      if (!existingExp.data?.length) {
        for (const item of initialSeed.experiences) {
          await client.models.ExperienceItem.create({ ...item }, authOpts);
          createdCount += 1;
        }
      }

      const existingEdu = await client.models.EducationItem.list(authOpts);
      if (!existingEdu.data?.length) {
        for (const item of initialSeed.education) {
          await client.models.EducationItem.create({ ...item }, authOpts);
          createdCount += 1;
        }
      }

      const existingSkills = await client.models.SkillCategoryItem.list(authOpts);
      if (!existingSkills.data?.length) {
        for (const item of initialSeed.skillCategories) {
          await client.models.SkillCategoryItem.create({ ...item }, authOpts);
          createdCount += 1;
        }
      }

      await revalidatePortfolioAction();
      await loadLiveRecords();
      notify(`Seed completado (${createdCount} registros creados en tablas vacías).`);
    } catch (error) {
      console.error('[admin] Seed failed:', error);
      notify('Error al ejecutar seed en DynamoDB.');
    } finally {
      setSeeding(false);
    }
  };

  const handleSignOut = async () => {
    if (!session.isPreview) {
      await signOut();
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
              {session.isPreview ? 'VISTA PREVIA LOCAL' : 'AWS AMPLIFY LIVE'}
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
          <div className="alert alert-ok" style={{ marginBottom: 18 }} role="status">
            {toast}
          </div>
        )}

        {tab === 'messages' && (
          <MessagesTab
            messages={messages}
            onUpdate={async (msg, status, adminNotes) => {
              if (!session.isPreview && msg.id) {
                await getAdminDataClient().models.ContactMessage.update(
                  { id: msg.id, status, adminNotes },
                  { authMode: 'userPool' }
                );
              }
              setMessages((prev) =>
                prev.map((m) => (m.id === msg.id ? { ...m, status, adminNotes } : m))
              );
              notify('Estado del mensaje actualizado.');
            }}
            onDelete={async (msg) => {
              if (!session.isPreview && msg.id) {
                await getAdminDataClient().models.ContactMessage.delete(
                  { id: msg.id },
                  { authMode: 'userPool' }
                );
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
              const client = getAdminDataClient();
              const payload = {
                slug: project.slug,
                sortOrder: project.sortOrder,
                category: project.category,
                year: project.year,
                titleEs: project.titleEs,
                titleEn: project.titleEn,
                summaryEs: project.summaryEs,
                summaryEn: project.summaryEn,
                challengeEs: project.challengeEs,
                challengeEn: project.challengeEn,
                architectureEs: project.architectureEs,
                architectureEn: project.architectureEn,
                impactEs: project.impactEs,
                impactEn: project.impactEn,
                tags: project.tags,
                coverImagePath: project.coverImagePath,
                repoUrl: project.repoUrl || undefined,
                liveUrl: project.liveUrl || undefined,
                featured: project.featured,
                published: project.published,
              };
              if (project.id) {
                await client.models.ProjectItem.update(
                  { id: project.id, ...payload },
                  { authMode: 'userPool' }
                );
              } else {
                await client.models.ProjectItem.create(payload, { authMode: 'userPool' });
              }
              await revalidatePortfolioAction();
              await loadLiveRecords();
              notify('Proyecto guardado y caché revalidada.');
            }}
            onDelete={async (project) => {
              if (!session.isPreview && project.id) {
                await getAdminDataClient().models.ProjectItem.delete(
                  { id: project.id },
                  { authMode: 'userPool' }
                );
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
              const client = getAdminDataClient();
              const payload = {
                slug: service.slug,
                sortOrder: service.sortOrder,
                iconKey: service.iconKey,
                titleEs: service.titleEs,
                titleEn: service.titleEn,
                descriptionEs: service.descriptionEs,
                descriptionEn: service.descriptionEn,
                highlightsEs: service.highlightsEs,
                highlightsEn: service.highlightsEn,
                published: service.published,
              };
              if (service.id) {
                await client.models.ServiceItem.update(
                  { id: service.id, ...payload },
                  { authMode: 'userPool' }
                );
              } else {
                await client.models.ServiceItem.create(payload, { authMode: 'userPool' });
              }
              await revalidatePortfolioAction();
              await loadLiveRecords();
              notify('Servicio guardado y caché revalidada.');
            }}
            onDelete={async (service) => {
              if (!session.isPreview && service.id) {
                await getAdminDataClient().models.ServiceItem.delete(
                  { id: service.id },
                  { authMode: 'userPool' }
                );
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
              const client = getAdminDataClient();
              const payload = {
                sortOrder: item.sortOrder,
                roleEs: item.roleEs,
                roleEn: item.roleEn,
                organization: item.organization,
                location: item.location,
                periodEs: item.periodEs,
                periodEn: item.periodEn,
                bulletsEs: item.bulletsEs,
                bulletsEn: item.bulletsEn,
                current: item.current,
                published: item.published,
              };
              if (item.id) {
                await client.models.ExperienceItem.update({ id: item.id, ...payload }, { authMode: 'userPool' });
              } else {
                await client.models.ExperienceItem.create(payload, { authMode: 'userPool' });
              }
              await revalidatePortfolioAction();
              await loadLiveRecords();
              notify('Experiencia actualizada.');
            }}
            onDeleteExperience={async (item) => {
              if (!session.isPreview && item.id) {
                await getAdminDataClient().models.ExperienceItem.delete({ id: item.id }, { authMode: 'userPool' });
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
              const client = getAdminDataClient();
              const payload = {
                sortOrder: item.sortOrder,
                degreeEs: item.degreeEs,
                degreeEn: item.degreeEn,
                institution: item.institution,
                yearEs: item.yearEs,
                yearEn: item.yearEn,
                distinctionEs: item.distinctionEs || undefined,
                distinctionEn: item.distinctionEn || undefined,
                published: item.published,
              };
              if (item.id) {
                await client.models.EducationItem.update({ id: item.id, ...payload }, { authMode: 'userPool' });
              } else {
                await client.models.EducationItem.create(payload, { authMode: 'userPool' });
              }
              await revalidatePortfolioAction();
              await loadLiveRecords();
              notify('Educación actualizada.');
            }}
            onDeleteEducation={async (item) => {
              if (!session.isPreview && item.id) {
                await getAdminDataClient().models.EducationItem.delete({ id: item.id }, { authMode: 'userPool' });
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
              const client = getAdminDataClient();
              const payload = {
                profileKey: updated.profileKey || 'primary',
                fullName: updated.fullName,
                headlineEs: updated.headlineEs,
                headlineEn: updated.headlineEn,
                subheadlineEs: updated.subheadlineEs,
                subheadlineEn: updated.subheadlineEn,
                bioEs: updated.bioEs,
                bioEn: updated.bioEn,
                locationEs: updated.locationEs,
                locationEn: updated.locationEn,
                email: updated.email,
                githubUrl: updated.githubUrl,
                linkedinUrl: updated.linkedinUrl,
                domain: updated.domain,
                availabilityEs: updated.availabilityEs,
                availabilityEn: updated.availabilityEn,
                currentRoleEs: updated.currentRoleEs,
                currentRoleEn: updated.currentRoleEn,
                cvStoragePath: updated.cvStoragePath || undefined,
                cvFileName: updated.cvFileName || undefined,
                avatarStoragePath: updated.avatarStoragePath || undefined,
              };
              if (updated.id) {
                await client.models.SiteProfile.update({ id: updated.id, ...payload }, { authMode: 'userPool' });
              } else {
                await client.models.SiteProfile.create(payload, { authMode: 'userPool' });
              }
              await revalidatePortfolioAction();
              await loadLiveRecords();
              notify('Perfil guardado y caché revalidada.');
            }}
          />
        )}
      </main>
    </div>
  );
}
