import { defineAuth } from '@aws-amplify/backend';

/**
 * Cognito authentication for the /admin console.
 * Create the admin user in the AWS Cognito console (or Amplify console)
 * and assign it to the "Admins" group so it can manage content and S3 assets.
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  groups: ['Admins'],
});
