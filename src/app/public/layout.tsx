import { Metadata } from 'next';
import { Web3Provider } from '@/components/providers/web3-provider';

export const metadata: Metadata = {
  title: 'Subscribe - Cyphera',
  description: 'Subscribe to products on Cyphera',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Web3Provider>
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900">
        <main className="flex-1">
          {children}
        </main>
      </div>
    </Web3Provider>
  );
}
