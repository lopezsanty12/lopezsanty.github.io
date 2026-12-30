import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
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
import { isSafeStoragePath } from './security';
import { SEED_PORTFOLIO_DATA } from './seed-data';
import type { PortfolioData, ResolvedPortfolioAssets } from './types';

type DbRow = Record<string, unknown>;

const DEFAULT_SSR_PRESIGN_SECONDS = 1800;

let cachedS3Client: S3Client | null = null;
let cachedS3Region = '';

function getServerS3Client(): S3Client {
  const region = process.env.BUCKET_REGION || process.env.AWS_REGION || 'us-east-1';
  if (!cachedS3Client || cachedS3Region !== region) {
    cachedS3Client = new S3Client({ region });
    cachedS3Region = region;
  }
  return cachedS3Client;
}

export function isS3IntegrationConfigured(): boolean {
  return Boolean(process.env.BUCKET_NAME);
}

/**
 * Resolves an S3 object key to a short-lived presigned URL on the server (SSR/ISR).
 * Passes through local paths and absolute HTTP(S) URLs unchanged.
 */
export async function resolveServerAssetUrl(
  path: string | null | undefined,
  expiresIn = DEFAULT_SSR_PRESIGN_SECONDS
): Promise<string> {
  if (!path) return '';
  const key = path.trim();
  if (!key) return '';
  if (key.startsWith('/') || key.startsWith('http://') || key.startsWith('https://')) {
    return key;
  }
  if (!isSafeStoragePath(key)) {
    return '';
  }
  const bucket = process.env.BUCKET_NAME;
  if (!bucket) {
    return '';
  }
  try {
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    return await getSignedUrl(getServerS3Client(), command, { expiresIn });
  } catch (error) {
    console.warn('[backend-server] Failed to sign S3 asset URL:', key, error);
    return '';
  }
}

/**
 * Presigns avatar, optional CV, and project cover URLs in parallel during SSR/ISR
 * so the initial HTML renders final media immediately without client fallback flashes.
 */
export async function resolvePortfolioAssets(
  data: PortfolioData
): Promise<ResolvedPortfolioAssets> {
  const [avatarUrl, cvUrl, projectEntries] = await Promise.all([
    resolveServerAssetUrl(data.profile.avatarStoragePath),
    resolveServerAssetUrl(data.profile.cvStoragePath),
    Promise.all(
      data.projects.map(async (project) => {
        const key = project.id ?? project.slug;
        const url = await resolveServerAssetUrl(project.coverImagePath);
        return [key, url] as const;
      })
    ),
  ]);

  const projectCoverUrls: Record<string, string> = {};
  for (const [key, url] of projectEntries) {
    if (url) {
      projectCoverUrls[key] = url;
    }
  }

  return { avatarUrl, cvUrl, projectCoverUrls };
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
