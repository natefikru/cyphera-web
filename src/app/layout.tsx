import { Inter } from 'next/font/google';
import './globals.css';
import { UserProvider as Auth0Provider } from '@auth0/nextjs-auth0/client';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Auth0Provider>
          {children}
          <Toaster />
        </Auth0Provider>
      </body>
    </html>
  );
}
