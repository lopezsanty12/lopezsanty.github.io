import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import ConfigureAmplifyClient from '@/components/ConfigureAmplifyClient';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://lopezsanty.com'),
  title: {
    default: 'Santiago López — Data & Cloud Architect · Backend Engineer',
    template: '%s | Santiago López',
  },
  description:
    'Portafolio y servicios de ingeniería de Santiago Ventura López Ralac: Plataformas de datos, Apache Kafka / Amazon MSK, Python, FastAPI, AWS, DevOps y observabilidad.',
  keywords: [
    'Santiago López',
    'Santiago Ventura López Ralac',
    'Data Engineer Guatemala',
    'Backend Engineer Python FastAPI',
    'AWS Amplify Gen 2',
    'Amazon MSK Kafka',
    'Cloud DevOps',
    'PostgreSQL DBA',
  ],
  authors: [{ name: 'Santiago Ventura López Ralac', url: 'https://lopezsanty.com' }],
  openGraph: {
    type: 'website',
    locale: 'es_GT',
    alternateLocale: ['en_US'],
    url: 'https://lopezsanty.com',
    siteName: 'Santiago López',
    title: 'Santiago López — Data & Cloud Architect · Backend Engineer',
    description:
      'Data platforms, streaming architecture, observability, and AWS cloud engineering.',
    images: ['/assets/project-web-infra.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Santiago López — Data & Cloud Architect · Backend Engineer',
    description:
      'Data platforms, streaming architecture, observability, and AWS cloud engineering.',
    images: ['/assets/project-web-infra.jpg'],
  },
  robots: {
    index: true,
    follow: true,
  },
};

const themeInitScript = `
(function () {
  try {
    var saved = localStorage.getItem('portfolio-theme');
    var theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    var savedLang = localStorage.getItem('portfolio-locale');
    if (savedLang === 'en' || savedLang === 'es') {
      document.documentElement.setAttribute('lang', savedLang);
    }
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      data-theme="dark"
      className={`${plusJakartaSans.variable} ${inter.variable} ${jetBrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ConfigureAmplifyClient />
        {children}
      </body>
    </html>
  );
}
