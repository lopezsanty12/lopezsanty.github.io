import type { Metadata } from 'next';
import { isAmplifyConfigured, isStorageConfigured } from '@/lib/amplify-config';
import { SEED_PORTFOLIO_DATA } from '@/lib/seed-data';
import AdminConsole from '@/components/admin/AdminConsole';

export const metadata: Metadata = {
  title: 'Admin Console',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return (
    <AdminConsole
      initialSeed={SEED_PORTFOLIO_DATA}
      isAmplifyLive={isAmplifyConfigured}
      isStorageLive={isStorageConfigured}
    />
  );
}
