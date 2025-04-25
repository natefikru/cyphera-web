import '@supabase/auth-helpers-nextjs';

declare module '@supabase/auth-helpers-nextjs' {
  interface User {
    user_id?: string;
    account_id?: string;
    workspace_id?: string;
    access_token?: string;
    // Add other custom properties as needed
  }
}
