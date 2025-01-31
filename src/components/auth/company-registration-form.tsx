'use client';

import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUser } from '@auth0/nextjs-auth0/client';
import { type ControllerRenderProps } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import {
  companyFormSchema,
  type CompanyFormData,
  type BusinessType,
} from '@/lib/validations/company';
import type { CypheraUser } from '@/types/auth0';
import { AccountType } from '@/types/api';

// Business type options
const BUSINESS_TYPES = [
  { value: 'llc' as BusinessType, label: 'Limited Liability Company (LLC)' },
  { value: 'corporation' as BusinessType, label: 'Corporation' },
  { value: 'sole_proprietorship' as BusinessType, label: 'Sole Proprietorship' },
  { value: 'partnership' as BusinessType, label: 'Partnership' },
  { value: 'non_profit' as BusinessType, label: 'Non-Profit Organization' },
] as const;

export function CompanyRegistrationForm() {
  const { user, error, isLoading } = useUser();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      business_name: '',
      business_type: undefined,
    },
  });

  // Show loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>
          Failed to load user data. Please try refreshing the page.
        </AlertDescription>
      </Alert>
    );
  }

  // Show not authenticated state
  if (!user) {
    return (
      <Alert>
        <AlertDescription>Please log in to continue.</AlertDescription>
      </Alert>
    );
  }

  const cypheraUser = user as CypheraUser;

  async function onSubmit(data: CompanyFormData) {
    if (!cypheraUser.account_id) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No account ID found. Please try logging in again.',
      });
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch('/api/account', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: data.business_name ?? '',
            business_name: data.business_name ?? '',
            business_type: data.business_type ?? '',
            account_type: AccountType.MERCHANT,
          }),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to update company information');
        }

        toast({
          title: 'Success',
          description: 'Company information updated successfully.',
        });

        // Redirect to dashboard
        window.location.href = '/';
      } catch (error) {
        console.error('Failed to update company information:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description:
            error instanceof Error
              ? error.message
              : 'Failed to update company information. Please try again.',
        });
      }
    });
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader className="relative">
        <div className="absolute right-6 top-6">
          <Button
            variant="outline"
            onClick={() => (window.location.href = '/api/auth/logout')}
            size="sm"
          >
            Sign Out
          </Button>
        </div>
        <CardTitle>Company Registration</CardTitle>
        <CardDescription>
          Complete your company profile to get started with Cyphera.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Alert className="mb-6">
          <AlertDescription>
            Please provide your company information to complete your profile.
          </AlertDescription>
        </Alert>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="business_name"
              render={({
                field,
              }: {
                field: ControllerRenderProps<CompanyFormData, 'business_name'>;
              }) => (
                <FormItem>
                  <FormLabel>Business Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter your business name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="business_type"
              render={({
                field,
              }: {
                field: ControllerRenderProps<CompanyFormData, 'business_type'>;
              }) => (
                <FormItem>
                  <FormLabel>Business Type</FormLabel>
                  <Select onValueChange={field.onChange} value={(field.value as string) || ''}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select your business type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BUSINESS_TYPES.map((type) => (
                        <SelectItem key={type.value} value={type.value || ''}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? 'Saving...' : 'Complete Registration'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
