import { UserProfile } from '@auth0/nextjs-auth0/client';
import { FullAccountResponse } from '@/types/api';
export interface CypheraUser extends UserProfile {
  user_id?: string;
  account_id?: string;
  workspace_id?: string;
  account_data?: FullAccountResponse;
  finished_onboarding?: boolean;
}
