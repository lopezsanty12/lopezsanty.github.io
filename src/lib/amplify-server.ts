import { cookies } from 'next/headers';
import { generateServerClientUsingCookies } from '@aws-amplify/adapter-nextjs/data';
import type { Schema } from '@amplify/data/resource';
import { amplifyOutputs, isAmplifyConfigured } from './amplify-config';
import { SEED_PORTFOLIO_DATA } from './seed-data';
import type {
  EducationData,
  ExperienceData,
  PortfolioData,
  ProjectCategory,
  ProjectData,
  ServiceData,
  SiteProfileData,
  SkillCategoryData,
} from './types';

function createServerDataClient() {
  if (!isAmplifyConfigured) {
    return null;
  }
  try {
    return generateServerClientUsingCookies<Schema>({
      config: amplifyOutputs as unknown as Parameters<
        typeof generateServerClientUsingCookies<Schema>
      >[0]['config'],
      cookies,
    });
  } catch (error) {
    console.warn('[amplify-server] Could not initialize cookie data client:', error);
    return null;
  }
}

function asStringArray(value: Array<string | null> | null | undefined): string[] {
  return (value ?? []).filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function normalizeCategory(value: string | null | undefined): ProjectCategory {
  if (value === 'DATA_AI' || value === 'CLOUD_DEVOPS' || value === 'FULLSTACK') {
    return value;
  }
  return 'FULLSTACK';
}

export function getCookieBasedServerClient() {
  return createServerDataClient();
}

/**
 * Fetches published portfolio content from AWS Amplify Data using explicit `authMode: 'apiKey'`.
 * Falls back cleanly to curated 2026 CV seed data whenever Amplify is not deployed yet
 * or a given model table is still empty.
 */
export async function getPortfolioData(): Promise<PortfolioData> {
  const client = createServerDataClient();
  if (!client) {
    return SEED_PORTFOLIO_DATA;
  }

  try {
    // Always pass explicit authMode on server calls so Amplify Gen 2 never falls back to IAM.
    const authOptions = { authMode: 'apiKey' as const };

    const [profileRes, servicesRes, projectsRes, expRes, eduRes, skillsRes] = await Promise.all([
      client.models.SiteProfile.list(authOptions),
      client.models.ServiceItem.list(authOptions),
      client.models.ProjectItem.list(authOptions),
      client.models.ExperienceItem.list(authOptions),
      client.models.EducationItem.list(authOptions),
      client.models.SkillCategoryItem.list(authOptions),
    ]);

    const rawProfile = profileRes.data?.[0];
    const profile: SiteProfileData = rawProfile
      ? {
          id: rawProfile.id,
          profileKey: rawProfile.profileKey,
          fullName: rawProfile.fullName,
          headlineEs: rawProfile.headlineEs,
          headlineEn: rawProfile.headlineEn,
          subheadlineEs: rawProfile.subheadlineEs,
          subheadlineEn: rawProfile.subheadlineEn,
          bioEs: rawProfile.bioEs,
          bioEn: rawProfile.bioEn,
          locationEs: rawProfile.locationEs,
          locationEn: rawProfile.locationEn,
          email: rawProfile.email,
          githubUrl: rawProfile.githubUrl,
          linkedinUrl: rawProfile.linkedinUrl,
          domain: rawProfile.domain,
          availabilityEs: rawProfile.availabilityEs,
          availabilityEn: rawProfile.availabilityEn,
          currentRoleEs: rawProfile.currentRoleEs,
          currentRoleEn: rawProfile.currentRoleEn,
          cvStoragePath: rawProfile.cvStoragePath ?? '',
          cvFileName: rawProfile.cvFileName ?? 'CV-Santiago-Lopez-2026.pdf',
          avatarStoragePath: rawProfile.avatarStoragePath ?? '/assets/profile.png',
        }
      : SEED_PORTFOLIO_DATA.profile;

    const services: ServiceData[] =
      servicesRes.data && servicesRes.data.length > 0
        ? servicesRes.data
            .filter((item) => item.published !== false)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => ({
              id: item.id,
              slug: item.slug,
              sortOrder: item.sortOrder,
              iconKey: item.iconKey,
              titleEs: item.titleEs,
              titleEn: item.titleEn,
              descriptionEs: item.descriptionEs,
              descriptionEn: item.descriptionEn,
              highlightsEs: asStringArray(item.highlightsEs),
              highlightsEn: asStringArray(item.highlightsEn),
              published: item.published !== false,
            }))
        : SEED_PORTFOLIO_DATA.services;

    const projects: ProjectData[] =
      projectsRes.data && projectsRes.data.length > 0
        ? projectsRes.data
            .filter((item) => item.published !== false)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => ({
              id: item.id,
              slug: item.slug,
              sortOrder: item.sortOrder,
              category: normalizeCategory(item.category),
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
              tags: asStringArray(item.tags),
              coverImagePath: item.coverImagePath ?? '/assets/project-web-infra.jpg',
              repoUrl: item.repoUrl ?? '',
              liveUrl: item.liveUrl ?? '',
              featured: Boolean(item.featured),
              published: item.published !== false,
            }))
        : SEED_PORTFOLIO_DATA.projects;

    const experiences: ExperienceData[] =
      expRes.data && expRes.data.length > 0
        ? expRes.data
            .filter((item) => item.published !== false)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => ({
              id: item.id,
              sortOrder: item.sortOrder,
              roleEs: item.roleEs,
              roleEn: item.roleEn,
              organization: item.organization,
              location: item.location,
              periodEs: item.periodEs,
              periodEn: item.periodEn,
              bulletsEs: asStringArray(item.bulletsEs),
              bulletsEn: asStringArray(item.bulletsEn),
              current: Boolean(item.current),
              published: item.published !== false,
            }))
        : SEED_PORTFOLIO_DATA.experiences;

    const education: EducationData[] =
      eduRes.data && eduRes.data.length > 0
        ? eduRes.data
            .filter((item) => item.published !== false)
            .sort((a, b) => a.sortOrder - b.sortOrder)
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
        : SEED_PORTFOLIO_DATA.education;

    const skillCategories: SkillCategoryData[] =
      skillsRes.data && skillsRes.data.length > 0
        ? skillsRes.data
            .filter((item) => item.published !== false)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((item) => ({
              id: item.id,
              sortOrder: item.sortOrder,
              nameEs: item.nameEs,
              nameEn: item.nameEn,
              skills: asStringArray(item.skills),
              published: item.published !== false,
            }))
        : SEED_PORTFOLIO_DATA.skillCategories;

    const hasLiveRecords = Boolean(
      rawProfile ||
        (servicesRes.data && servicesRes.data.length > 0) ||
        (projectsRes.data && projectsRes.data.length > 0) ||
        (expRes.data && expRes.data.length > 0)
    );

    return {
      profile,
      services,
      projects,
      experiences,
      education,
      skillCategories,
      source: hasLiveRecords ? 'amplify' : 'seed',
    };
  } catch (error) {
    console.warn('[amplify-server] Falling back to seed portfolio data:', error);
    return SEED_PORTFOLIO_DATA;
  }
}
