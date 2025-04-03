'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { PaginationControls } from '@/components/pagination-controls';

interface TransactionsPaginationProps {
  currentPage: number;
  hasMore: boolean;
  startItem: number;
  endItem: number;
  total: number;
}

export function TransactionsPagination({
  currentPage,
  hasMore,
  startItem,
  endItem,
  total,
}: TransactionsPaginationProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handlePageChange = (page: number) => {
    startTransition(() => {
      router.push(`/transactions?page=${page}`);
    });
  };

  return (
    <div className={`mt-auto pt-6 border-t ${isPending ? 'opacity-70' : ''}`}>
      <PaginationControls
        currentPage={currentPage}
        hasMore={hasMore}
        startItem={startItem}
        endItem={endItem}
        total={total}
        onPageChange={handlePageChange}
      />
    </div>
  );
}
