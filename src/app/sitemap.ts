import type { MetadataRoute } from 'next';
import { getPortfolioData } from '@/lib/backend-server';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getPortfolioData();
  const baseUrl = `https://${data.profile.domain || 'lopezsanty.com'}`;
  const now = new Date();

  const projectEntries: MetadataRoute.Sitemap = data.projects.map((project) => ({
    url: `${baseUrl}/projects/${encodeURIComponent(project.slug)}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: project.featured ? 0.9 : 0.8,
  }));

  return [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 1,
    },
    ...projectEntries,
  ];
}
