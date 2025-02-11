import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Web3Provider } from '@/components/providers/web3-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Cyphera',
  description: 'Web3 Subscription Platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Web3Provider>
          {children}
          <Toaster />
        </Web3Provider>
      </body>
    </html>
  );
}
