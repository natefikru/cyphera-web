'use client';

import { Building2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CompanyRegistrationForm } from '@/components/auth/company-registration-form';
import type { CypheraSupabaseUser } from '@/types/supabase';

interface SettingsFormProps {
  user: CypheraSupabaseUser;
}

/**
 * SettingsForm component
 * Displays a tabbed interface for managing various account settings
 */
export function SettingsForm({ user }: SettingsFormProps) {
  return (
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
            <CompanyRegistrationForm user={user} />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
