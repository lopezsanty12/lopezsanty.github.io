import { createClient, createClientFromEnv } from '@aws-amplifygen3/backend-client-js';
import { BACKEND_PUBLISHABLE_KEY, BACKEND_URL, isBackendConfigured } from './backend-config';
import {
  mapEducationRow,
  mapExperienceRow,
  mapProfileRow,
  mapProjectRow,
  mapServiceRow,
  mapSkillCategoryRow,
} from './backend-mappers';
import { SEED_PORTFOLIO_DATA } from './seed-data';
import type { PortfolioData } from './types';

type DbRow = Record<string, unknown>;

export function isS3IntegrationConfigured(): boolean {
  return Boolean(process.env.BUCKET_NAME);
}

export function getServerBackendClient() {
  if (!isBackendConfigured) {
    return null;
  }
  try {
    return createClientFromEnv();
  } catch (error) {
    console.warn('[backend-server] Could not initialize Amplify Gen 3 client:', error);
    return null;
  }
}

/**
 * Verifies a Better Auth Bearer JWT by querying an authenticated-only table under RLS.
 */
export async function verifyAdminToken(token: string): Promise<boolean> {
  if (!isBackendConfigured) {
    return false;
  }
  const cleanToken = token.trim();
  if (!cleanToken) {
    return false;
  }
  try {
    const authedClient = createClient(BACKEND_URL, BACKEND_PUBLISHABLE_KEY, {
      webTokenProvider: () => cleanToken,
    });
    // Only `authenticated` has SELECT grant + RLS on contact_messages (`anon` is INSERT-only).
    const { error } = await authedClient.from('contact_messages').select('id').limit(1);
    return !error;
  } catch (error) {
    console.warn('[backend-server] Admin token verification failed:', error);
    return false;
  }
}

/**
 * Verifies a Better Auth session cookie header against the Amplify Gen 3 auth endpoint.
 */
export async function verifyAdminCookieHeader(cookieHeader: string): Promise<boolean> {
  if (!isBackendConfigured || !cookieHeader) {
    return false;
  }
  try {
    const response = await fetch(`${BACKEND_URL}/auth/get-session`, {
      method: 'GET',
      headers: {
        apikey: BACKEND_PUBLISHABLE_KEY,
        cookie: cookieHeader,
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      return false;
    }

    const payload = (await response.json()) as {
      session?: { user?: unknown } | null;
      user?: unknown;
    } | null;

    return Boolean(payload?.session?.user || payload?.user);
  } catch (error) {
    console.warn('[backend-server] Admin cookie verification failed:', error);
    return false;
  }
}

/**
 * Verifies that an incoming request carries a valid authenticated Better Auth session.
 * Used by server-side S3 write/delete API routes.
 */
export async function verifyAdminRequest(request: Request): Promise<boolean> {
  if (!isBackendConfigured) {
    return false;
  }
  const cookieHeader = request.headers.get('cookie') ?? '';
  const authHeader = request.headers.get('authorization') ?? '';
  if (!cookieHeader && !authHeader) {
    return false;
  }

  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  if (bearerMatch) {
    const tokenOk = await verifyAdminToken(bearerMatch[1]);
    if (tokenOk) {
      return true;
    }
  }

  return verifyAdminCookieHeader(cookieHeader);
}

/**
 * Fetches published portfolio content from AWS Amplify Gen 3 PostgreSQL 17 Data API (PostgREST).
 * Falls back cleanly to curated 2026 CV seed data whenever the backend is unconfigured,
 * paused (e.g. Basic plan idle pause), or tables are still empty.
 */
export async function getPortfolioData(): Promise<PortfolioData> {
  const client = getServerBackendClient();
  if (!client) {
    return SEED_PORTFOLIO_DATA;
  }

  try {
    const [profileRes, servicesRes, projectsRes, expRes, eduRes, skillsRes] = await Promise.all([
      client.from('site_profile').select('*').limit(1),
      client.from('service_items').select('*').order('sort_order', { ascending: true }),
      client.from('project_items').select('*').order('sort_order', { ascending: true }),
      client.from('experience_items').select('*').order('sort_order', { ascending: true }),
      client.from('education_items').select('*').order('sort_order', { ascending: true }),
      client.from('skill_categories').select('*').order('sort_order', { ascending: true }),
    ]);

    const firstError =
      profileRes.error ??
      servicesRes.error ??
      projectsRes.error ??
      expRes.error ??
      eduRes.error ??
      skillsRes.error;

    if (firstError) {
      console.warn('[backend-server] Falling back to seed data due to Data API error:', firstError);
      return SEED_PORTFOLIO_DATA;
    }

    const profileRows = (profileRes.data ?? []) as DbRow[];
    const serviceRows = (servicesRes.data ?? []) as DbRow[];
    const projectRows = (projectsRes.data ?? []) as DbRow[];
    const expRows = (expRes.data ?? []) as DbRow[];
    const eduRows = (eduRes.data ?? []) as DbRow[];
    const skillRows = (skillsRes.data ?? []) as DbRow[];

    const profile = profileRows[0] ? mapProfileRow(profileRows[0]) : SEED_PORTFOLIO_DATA.profile;
    const services =
      serviceRows.length > 0
        ? serviceRows.map(mapServiceRow).filter((item) => item.published)
        : SEED_PORTFOLIO_DATA.services;
    const projects =
      projectRows.length > 0
        ? projectRows.map(mapProjectRow).filter((item) => item.published)
        : SEED_PORTFOLIO_DATA.projects;
    const experiences =
      expRows.length > 0
        ? expRows.map(mapExperienceRow).filter((item) => item.published)
        : SEED_PORTFOLIO_DATA.experiences;
    const education =
      eduRows.length > 0
        ? eduRows.map(mapEducationRow).filter((item) => item.published)
        : SEED_PORTFOLIO_DATA.education;
    const skillCategories =
      skillRows.length > 0
        ? skillRows.map(mapSkillCategoryRow).filter((item) => item.published)
        : SEED_PORTFOLIO_DATA.skillCategories;

    const hasLiveRecords = Boolean(
      profileRows.length > 0 ||
      serviceRows.length > 0 ||
      projectRows.length > 0 ||
      expRows.length > 0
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
    console.warn('[backend-server] Falling back to seed portfolio data:', error);
    return SEED_PORTFOLIO_DATA;
  }
}
