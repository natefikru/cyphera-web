import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Subscribe - Cyphera',
  description: 'Subscribe to products on Cyphera',
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <a href="/" className="font-normal flex space-x-2 items-center text-sm text-black">
            <div className="h-5 w-6 bg-black dark:bg-white rounded-br-lg rounded-tr-sm rounded-tl-lg rounded-bl-sm flex-shrink-0" />
            <span className="font-medium text-black dark:text-white">Cyphera</span>
          </a>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
