import rawOutputs from '@outputs';

export interface AmplifyOutputsShape {
  version?: string;
  auth?: {
    user_pool_id?: string;
    aws_region?: string;
    user_pool_client_id?: string;
    identity_pool_id?: string;
    [key: string]: unknown;
  };
  data?: {
    url?: string;
    aws_region?: string;
    api_key?: string;
    default_authorization_type?: string;
    [key: string]: unknown;
  };
  storage?: {
    aws_region?: string;
    bucket_name?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export const amplifyOutputs = rawOutputs as AmplifyOutputsShape;

export const isAmplifyConfigured = Boolean(
  amplifyOutputs?.data?.url && amplifyOutputs?.auth?.user_pool_id
);

export const isStorageConfigured = Boolean(amplifyOutputs?.storage?.bucket_name);
