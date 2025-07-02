import { Metadata } from 'next';
import { Web3Provider } from '@/components/providers/web3-provider';
import { CustomerSidebar } from '@/components/public/customer-sidebar';

export const metadata: Metadata = {
  title: 'Subscribe - Cyphera',
  description: 'Subscribe to products on Cyphera',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Web3Provider>
      <div className="min-h-screen bg-background">
        <div className="flex h-screen bg-white dark:bg-neutral-900">
          <CustomerSidebar />
          <main className="flex-1 flex flex-col min-h-screen">
            {children}
          </main>
        </div>
      </div>
    </Web3Provider>
  );
}
