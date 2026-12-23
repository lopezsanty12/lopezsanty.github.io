'use client';

import { useEffect } from 'react';
import { ensureClientAmplifyConfigured } from '@/lib/amplify-client';

export default function ConfigureAmplifyClient() {
  useEffect(() => {
    ensureClientAmplifyConfigured();
  }, []);

  return null;
}
