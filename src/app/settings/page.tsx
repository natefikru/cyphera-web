'use server';

import { getSession } from '@auth0/nextjs-auth0';
import { redirect } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MainSidebar } from '@/components/layout/main-sidebar';
import { Building2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CompanyRegistrationForm } from '@/components/auth/company-registration-form';

export default async function SettingsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect('/');
  }

  return (
    <div className="flex h-screen bg-white dark:bg-neutral-900">
      <MainSidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-8 space-y-6">
          <h1 className="text-3xl font-bold">Settings</h1>

          <Tabs defaultValue="account" className="space-y-6">
            <TabsList>
              <TabsTrigger value="account" className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Account
              </TabsTrigger>
            </TabsList>

            <TabsContent value="account" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Account Information</CardTitle>
                  <CardDescription>
                    Complete your account setup and manage your company information
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CompanyRegistrationForm />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
