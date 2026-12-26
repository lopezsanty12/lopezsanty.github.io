import type { Metadata } from 'next';
import { isBackendConfigured } from '@/lib/backend-config';
import { isS3IntegrationConfigured } from '@/lib/backend-server';
import { isLeadNotificationConfigured } from '@/lib/notifications';
import { SEED_PORTFOLIO_DATA } from '@/lib/seed-data';
import AdminConsole from '@/components/admin/AdminConsole';

export const metadata: Metadata = {
  title: 'Admin Console',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';

export default function AdminPage() {
  return (
    <AdminConsole
      initialSeed={SEED_PORTFOLIO_DATA}
      isAmplifyLive={isBackendConfigured}
      isStorageLive={isS3IntegrationConfigured()}
      isLeadNotifyLive={isLeadNotificationConfigured()}
    />
  );
}
