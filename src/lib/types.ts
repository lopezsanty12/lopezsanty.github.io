export type Locale = 'es' | 'en';
export type Theme = 'dark' | 'light';
export type ProjectCategory = 'DATA_AI' | 'CLOUD_DEVOPS' | 'FULLSTACK';
export type MessageStatus = 'NEW' | 'READ' | 'REPLIED' | 'ARCHIVED';

export interface SiteProfileData {
  id?: string;
  profileKey: string;
  fullName: string;
  headlineEs: string;
  headlineEn: string;
  subheadlineEs: string;
  subheadlineEn: string;
  bioEs: string;
  bioEn: string;
  locationEs: string;
  locationEn: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  domain: string;
  availabilityEs: string;
  availabilityEn: string;
  currentRoleEs: string;
  currentRoleEn: string;
  cvStoragePath: string;
  cvFileName: string;
  avatarStoragePath: string;
}

export interface ServiceData {
  id?: string;
  slug: string;
  sortOrder: number;
  iconKey: string;
  titleEs: string;
  titleEn: string;
  descriptionEs: string;
  descriptionEn: string;
  highlightsEs: string[];
  highlightsEn: string[];
  published: boolean;
}

export interface ProjectData {
  id?: string;
  slug: string;
  sortOrder: number;
  category: ProjectCategory;
  year: string;
  titleEs: string;
  titleEn: string;
  summaryEs: string;
  summaryEn: string;
  challengeEs: string;
  challengeEn: string;
  architectureEs: string;
  architectureEn: string;
  impactEs: string;
  impactEn: string;
  tags: string[];
  coverImagePath: string;
  repoUrl: string;
  liveUrl: string;
  featured: boolean;
  published: boolean;
}

export interface ExperienceData {
  id?: string;
  sortOrder: number;
  roleEs: string;
  roleEn: string;
  organization: string;
  location: string;
  periodEs: string;
  periodEn: string;
  bulletsEs: string[];
  bulletsEn: string[];
  current: boolean;
  published: boolean;
}

export interface EducationData {
  id?: string;
  sortOrder: number;
  degreeEs: string;
  degreeEn: string;
  institution: string;
  yearEs: string;
  yearEn: string;
  distinctionEs: string;
  distinctionEn: string;
  published: boolean;
}

export interface SkillCategoryData {
  id?: string;
  sortOrder: number;
  nameEs: string;
  nameEn: string;
  skills: string[];
  published: boolean;
}

export interface ContactMessageData {
  id?: string;
  name: string;
  email: string;
  organization: string;
  serviceInterest: string;
  message: string;
  locale: string;
  status: MessageStatus;
  adminNotes: string;
  createdAt?: string;
}

export interface PortfolioData {
  profile: SiteProfileData;
  services: ServiceData[];
  projects: ProjectData[];
  experiences: ExperienceData[];
  education: EducationData[];
  skillCategories: SkillCategoryData[];
  source: 'amplify' | 'seed';
}

export interface ResolvedPortfolioAssets {
  avatarUrl: string;
  cvUrl: string;
  projectCoverUrls: Record<string, string>;
}
