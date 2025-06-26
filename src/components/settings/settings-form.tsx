'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { CypheraWeb3AuthUser } from '@/types/auth';

interface SettingsFormProps {
  user: CypheraWeb3AuthUser;
}

/**
 * SettingsForm component
 * Displays a tabbed interface for managing various account settings
 */
export function SettingsForm({ user }: SettingsFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [displayName, setDisplayName] = useState(user.name || '');
  const [email] = useState(user.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // TODO: Implement settings update with Web3Auth
      console.log('Settings update:', { displayName, email });

      // Placeholder for actual update logic
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Settings update failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!user || !user.id || !user.email) {
    return (
      <Alert>
        <AlertDescription>Invalid user data. Please log in again.</AlertDescription>
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account Settings</CardTitle>
        <CardDescription>Update your account information and preferences.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} disabled />
          </div>

          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </div>

          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
