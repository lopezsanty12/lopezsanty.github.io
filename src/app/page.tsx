import { isBackendConfigured } from '@/lib/backend-config';
import { getPortfolioData, resolvePortfolioAssets } from '@/lib/backend-server';
import { escapeJsonLd } from '@/lib/security';
import PortfolioShell from '@/components/PortfolioShell';

export const revalidate = 300;

export default async function HomePage() {
  const data = await getPortfolioData();
  const initialAssets = await resolvePortfolioAssets(data);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: data.profile.fullName,
    jobTitle: data.profile.headlineEn,
    url: `https://${data.profile.domain}`,
    email: `mailto:${data.profile.email}`,
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'GT',
    },
    sameAs: [data.profile.githubUrl, data.profile.linkedinUrl],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: escapeJsonLd(jsonLd) }}
      />
      <PortfolioShell
        initialData={data}
        initialAssets={initialAssets}
        isAmplifyLive={isBackendConfigured}
      />
    </>
  );
}
