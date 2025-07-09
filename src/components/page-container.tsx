'use client';

interface PageContainerProps {
  children: React.ReactNode;
}

/**
 * PageContainer component
 * Provides a consistent content container for pages (sidebar is handled by layout)
 */
export function PageContainer({ children }: PageContainerProps) {
  return (
    <div className="container mx-auto p-8 space-y-6">
      {children}
    </div>
  );
}
