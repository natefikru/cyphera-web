'use client';

import { useRouter } from 'next/navigation';
import { PaginationControls } from '@/components/pagination-controls';

interface CustomersPaginationProps {
  currentPage: number;
  hasMore: boolean;
  startItem: number;
  endItem: number;
  total: number;
}

export function CustomersPagination({
  currentPage,
  hasMore,
  startItem,
  endItem,
  total,
}: CustomersPaginationProps) {
  const router = useRouter();

  return (
    <div className="mt-auto pt-6 border-t">
      <PaginationControls
        currentPage={currentPage}
        hasMore={hasMore}
        startItem={startItem}
        endItem={endItem}
        total={total}
        onPageChange={(page) => {
          router.push(`/customers?page=${page}`);
        }}
      />
    </div>
  );
}
