'use client';

import { MainSidebar } from '@/components/layout/main-sidebar';

interface PageContainerProps {
  children: React.ReactNode;
}

/**
 * PageContainer component
 * Provides a consistent layout for pages with a sidebar and main content area
 */
export function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">{children}</div>
      </main>
    </div>
  );
}
