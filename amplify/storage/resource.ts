import { defineStorage } from '@aws-amplify/backend';

/**
 * S3 storage bucket for portfolio cover images and CV PDF uploads.
 * Note: Cognito group members do not inherit `authenticated` permissions,
 * so `Admins` is explicitly granted read/write/delete on each prefix.
 */
export const storage = defineStorage({
  name: 'portfolioAssets',
  access: (allow) => ({
    'public/media/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read']),
      allow.groups(['Admins']).to(['read', 'write', 'delete']),
    ],
    'public/cv/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read']),
      allow.groups(['Admins']).to(['read', 'write', 'delete']),
    ],
  }),
});
