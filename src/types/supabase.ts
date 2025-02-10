import { User } from '@supabase/supabase-js';
import { FullAccountResponse } from '@/types/api';

export interface CypheraSupabaseUser extends User {
  user_id?: string;
  account_id?: string;
  workspace_id?: string;
  account_data?: FullAccountResponse;
  provider?: string;
  access_token?: string;
}

export interface SupabaseSession {
  user: CypheraSupabaseUser | null;
  error: Error | null;
}
