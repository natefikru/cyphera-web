/**
 * Response structure for user data
 */
export interface UserResponse {
  id: string;
  object: string;
  supabase_id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  display_name?: string;
  picture_url?: string;
  phone?: string;
  timezone?: string;
  locale?: string;
  email_verified: boolean;
  two_factor_enabled: boolean;
  status: string;
  metadata?: Record<string, unknown>;
  created: number;
  updated: number;
}
