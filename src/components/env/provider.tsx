import { ClientEnvProvider } from './client';

// This is a server component (no "use client" directive)
export default function EnvProvider({ children }: { children: React.ReactNode }) {
  return <ClientEnvProvider>{children}</ClientEnvProvider>;
}
