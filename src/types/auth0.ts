import type { UserProfile } from '@auth0/nextjs-auth0/client';

export interface CypheraAppMetadata {
  accountCreated: boolean;
  cypheraAccountId: string;
  cypheraUserId: string;
  cypheraWorkspaceId: string;
  accountType: string;
  finished_onboarding: boolean;
}

export interface CypheraUser extends UserProfile {
  app_metadata: CypheraAppMetadata;
}
