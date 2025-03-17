import { User } from '@supabase/supabase-js';

export interface ExtendedUser extends User {
  email_verified: boolean;
}

export type CypheraSupabaseUser = User & {
  access_token: string;
  account_id: string;
  workspace_id: string;
  user_id: string;
  user_metadata: Record<string, any>;
  app_metadata: Record<string, any>;
}; 