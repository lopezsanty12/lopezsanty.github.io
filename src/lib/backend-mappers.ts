import type {
  ContactMessageData,
  EducationData,
  ExperienceData,
  MessageStatus,
  ProjectCategory,
  ProjectData,
  ServiceData,
  SiteProfileData,
  SkillCategoryData,
} from './types';

type DbRow = Record<string, unknown>;

function asStr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asBool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asStrArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export function normalizeCategory(value: unknown): ProjectCategory {
  if (value === 'DATA_AI' || value === 'CLOUD_DEVOPS' || value === 'FULLSTACK') {
    return value;
  }
  return 'FULLSTACK';
}

export function normalizeStatus(value: unknown): MessageStatus {
  if (value === 'NEW' || value === 'READ' || value === 'REPLIED' || value === 'ARCHIVED') {
    return value;
  }
  return 'NEW';
}

export function mapProfileRow(row: DbRow): SiteProfileData {
  return {
    id: asStr(row.id) || undefined,
    profileKey: asStr(row.profile_key, 'primary'),
    fullName: asStr(row.full_name),
    headlineEs: asStr(row.headline_es),
    headlineEn: asStr(row.headline_en),
    subheadlineEs: asStr(row.subheadline_es),
    subheadlineEn: asStr(row.subheadline_en),
    bioEs: asStr(row.bio_es),
    bioEn: asStr(row.bio_en),
    locationEs: asStr(row.location_es, 'Guatemala'),
    locationEn: asStr(row.location_en, 'Guatemala'),
    email: asStr(row.email),
    githubUrl: asStr(row.github_url),
    linkedinUrl: asStr(row.linkedin_url),
    domain: asStr(row.domain, 'lopezsanty.com'),
    availabilityEs: asStr(row.availability_es),
    availabilityEn: asStr(row.availability_en),
    currentRoleEs: asStr(row.current_role_es),
    currentRoleEn: asStr(row.current_role_en),
    cvStoragePath: asStr(row.cv_storage_path),
    cvFileName: asStr(row.cv_file_name, 'CV-Santiago-Lopez-2026.pdf'),
    avatarStoragePath: asStr(row.avatar_storage_path, '/assets/profile.png'),
  };
}

export function profileToRow(profile: SiteProfileData): DbRow {
  return {
    profile_key: profile.profileKey || 'primary',
    full_name: profile.fullName,
    headline_es: profile.headlineEs,
    headline_en: profile.headlineEn,
    subheadline_es: profile.subheadlineEs,
    subheadline_en: profile.subheadlineEn,
    bio_es: profile.bioEs,
    bio_en: profile.bioEn,
    location_es: profile.locationEs || 'Guatemala',
    location_en: profile.locationEn || 'Guatemala',
    email: profile.email,
    github_url: profile.githubUrl || '',
    linkedin_url: profile.linkedinUrl || '',
    domain: profile.domain || 'lopezsanty.com',
    availability_es: profile.availabilityEs || '',
    availability_en: profile.availabilityEn || '',
    current_role_es: profile.currentRoleEs || '',
    current_role_en: profile.currentRoleEn || '',
    cv_storage_path: profile.cvStoragePath || '',
    cv_file_name: profile.cvFileName || 'CV-Santiago-Lopez-2026.pdf',
    avatar_storage_path: profile.avatarStoragePath || '/assets/profile.png',
    updated_at: new Date().toISOString(),
  };
}

export function mapServiceRow(row: DbRow): ServiceData {
  return {
    id: asStr(row.id) || undefined,
    slug: asStr(row.slug),
    sortOrder: asNum(row.sort_order, 1),
    iconKey: asStr(row.icon_key, 'layers'),
    titleEs: asStr(row.title_es),
    titleEn: asStr(row.title_en),
    descriptionEs: asStr(row.description_es),
    descriptionEn: asStr(row.description_en),
    highlightsEs: asStrArray(row.highlights_es),
    highlightsEn: asStrArray(row.highlights_en),
    published: asBool(row.published, true),
  };
}

export function serviceToRow(service: ServiceData): DbRow {
  return {
    slug: service.slug,
    sort_order: service.sortOrder,
    icon_key: service.iconKey || 'layers',
    title_es: service.titleEs,
    title_en: service.titleEn,
    description_es: service.descriptionEs,
    description_en: service.descriptionEn,
    highlights_es: service.highlightsEs,
    highlights_en: service.highlightsEn,
    published: service.published,
    updated_at: new Date().toISOString(),
  };
}

export function mapProjectRow(row: DbRow): ProjectData {
  return {
    id: asStr(row.id) || undefined,
    slug: asStr(row.slug),
    sortOrder: asNum(row.sort_order, 1),
    category: normalizeCategory(row.category),
    year: asStr(row.year, '2026'),
    titleEs: asStr(row.title_es),
    titleEn: asStr(row.title_en),
    summaryEs: asStr(row.summary_es),
    summaryEn: asStr(row.summary_en),
    challengeEs: asStr(row.challenge_es),
    challengeEn: asStr(row.challenge_en),
    architectureEs: asStr(row.architecture_es),
    architectureEn: asStr(row.architecture_en),
    impactEs: asStr(row.impact_es),
    impactEn: asStr(row.impact_en),
    tags: asStrArray(row.tags),
    coverImagePath: asStr(row.cover_image_path, '/assets/project-web-infra.jpg'),
    repoUrl: asStr(row.repo_url),
    liveUrl: asStr(row.live_url),
    featured: asBool(row.featured, false),
    published: asBool(row.published, true),
  };
}

export function projectToRow(project: ProjectData): DbRow {
  return {
    slug: project.slug,
    sort_order: project.sortOrder,
    category: project.category,
    year: project.year,
    title_es: project.titleEs,
    title_en: project.titleEn,
    summary_es: project.summaryEs,
    summary_en: project.summaryEn,
    challenge_es: project.challengeEs || '',
    challenge_en: project.challengeEn || '',
    architecture_es: project.architectureEs || '',
    architecture_en: project.architectureEn || '',
    impact_es: project.impactEs || '',
    impact_en: project.impactEn || '',
    tags: project.tags,
    cover_image_path: project.coverImagePath || '/assets/project-web-infra.jpg',
    repo_url: project.repoUrl || '',
    live_url: project.liveUrl || '',
    featured: project.featured,
    published: project.published,
    updated_at: new Date().toISOString(),
  };
}

export function mapExperienceRow(row: DbRow): ExperienceData {
  return {
    id: asStr(row.id) || undefined,
    sortOrder: asNum(row.sort_order, 1),
    roleEs: asStr(row.role_es),
    roleEn: asStr(row.role_en),
    organization: asStr(row.organization),
    location: asStr(row.location),
    periodEs: asStr(row.period_es),
    periodEn: asStr(row.period_en),
    bulletsEs: asStrArray(row.bullets_es),
    bulletsEn: asStrArray(row.bullets_en),
    current: asBool(row.is_current, false),
    published: asBool(row.published, true),
  };
}

export function experienceToRow(item: ExperienceData): DbRow {
  return {
    sort_order: item.sortOrder,
    role_es: item.roleEs,
    role_en: item.roleEn,
    organization: item.organization,
    location: item.location,
    period_es: item.periodEs,
    period_en: item.periodEn,
    bullets_es: item.bulletsEs,
    bullets_en: item.bulletsEn,
    is_current: item.current,
    published: item.published,
    updated_at: new Date().toISOString(),
  };
}

export function mapEducationRow(row: DbRow): EducationData {
  return {
    id: asStr(row.id) || undefined,
    sortOrder: asNum(row.sort_order, 1),
    degreeEs: asStr(row.degree_es),
    degreeEn: asStr(row.degree_en),
    institution: asStr(row.institution),
    yearEs: asStr(row.year_es),
    yearEn: asStr(row.year_en),
    distinctionEs: asStr(row.distinction_es),
    distinctionEn: asStr(row.distinction_en),
    published: asBool(row.published, true),
  };
}

export function educationToRow(item: EducationData): DbRow {
  return {
    sort_order: item.sortOrder,
    degree_es: item.degreeEs,
    degree_en: item.degreeEn,
    institution: item.institution,
    year_es: item.yearEs,
    year_en: item.yearEn,
    distinction_es: item.distinctionEs || '',
    distinction_en: item.distinctionEn || '',
    published: item.published,
    updated_at: new Date().toISOString(),
  };
}

export function mapSkillCategoryRow(row: DbRow): SkillCategoryData {
  return {
    id: asStr(row.id) || undefined,
    sortOrder: asNum(row.sort_order, 1),
    nameEs: asStr(row.name_es),
    nameEn: asStr(row.name_en),
    skills: asStrArray(row.skills),
    published: asBool(row.published, true),
  };
}

export function skillCategoryToRow(item: SkillCategoryData): DbRow {
  return {
    sort_order: item.sortOrder,
    name_es: item.nameEs,
    name_en: item.nameEn,
    skills: item.skills,
    published: item.published,
    updated_at: new Date().toISOString(),
  };
}

export function mapMessageRow(row: DbRow): ContactMessageData {
  return {
    id: asStr(row.id) || undefined,
    name: asStr(row.name),
    email: asStr(row.email),
    organization: asStr(row.organization),
    serviceInterest: asStr(row.service_interest),
    message: asStr(row.message),
    locale: asStr(row.locale, 'es'),
    status: normalizeStatus(row.status),
    adminNotes: asStr(row.admin_notes),
    createdAt: asStr(row.created_at) || undefined,
  };
}
