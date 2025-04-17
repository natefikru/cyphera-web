import { User } from '@supabase/supabase-js';

export interface CypheraSupabaseUser extends User {
  user_id?: string;
  account_id?: string;
  workspace_id?: string;
  provider?: string;
  access_token?: string;
}

export interface SupabaseSession {
  user: CypheraSupabaseUser | null;
  error: Error | null;
}
