import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectCaseView from '@/components/ProjectCaseView';
import { isBackendConfigured } from '@/lib/backend-config';
import { getPortfolioData, resolveServerAssetUrl } from '@/lib/backend-server';
import { escapeJsonLd, sanitizeAssetUrl } from '@/lib/security';

export const revalidate = 300;

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPortfolioData();
  const project = data.projects.find((item) => item.slug === slug);

  if (!project) {
    return {
      title: 'Proyecto no encontrado',
      robots: { index: false, follow: false },
    };
  }

  const baseUrl = `https://${data.profile.domain || 'lopezsanty.com'}`;
  const canonicalUrl = `${baseUrl}/projects/${encodeURIComponent(project.slug)}`;
  const resolvedCover = await resolveServerAssetUrl(project.coverImagePath);
  const ogImage = sanitizeAssetUrl(resolvedCover) || '/assets/og-brand-card.png';

  return {
    title: project.titleEs,
    description: project.summaryEs,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      siteName: data.profile.fullName,
      title: `${project.titleEs} | ${data.profile.fullName}`,
      description: project.summaryEs,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: project.titleEs,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${project.titleEs} | ${data.profile.fullName}`,
      description: project.summaryEs,
      images: [ogImage],
    },
  };
}

export default async function ProjectCasePage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const data = await getPortfolioData();
  const project = data.projects.find((item) => item.slug === slug);

  if (!project) {
    notFound();
  }

  const otherProjects = data.projects.filter((item) => item.slug !== project.slug).slice(0, 3);
  const [initialCoverUrl, otherCoverEntries] = await Promise.all([
    resolveServerAssetUrl(project.coverImagePath),
    Promise.all(
      otherProjects.map(async (item) => {
        const url = await resolveServerAssetUrl(item.coverImagePath);
        return [item.slug, url] as const;
      })
    ),
  ]);
  const initialOtherCovers: Record<string, string> = {};
  for (const [key, url] of otherCoverEntries) {
    if (url) {
      initialOtherCovers[key] = url;
    }
  }
  const baseUrl = `https://${data.profile.domain || 'lopezsanty.com'}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.titleEs,
    alternateName: project.titleEn,
    description: project.summaryEs,
    url: `${baseUrl}/projects/${encodeURIComponent(project.slug)}`,
    dateCreated: project.year,
    keywords: project.tags.join(', '),
    author: {
      '@type': 'Person',
      name: data.profile.fullName,
      url: baseUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(jsonLd) }}
      />
      <ProjectCaseView
        project={project}
        otherProjects={otherProjects}
        profile={data.profile}
        initialCoverUrl={initialCoverUrl}
        initialOtherCovers={initialOtherCovers}
        isAmplifyLive={isBackendConfigured}
      />
    </>
  );
}
