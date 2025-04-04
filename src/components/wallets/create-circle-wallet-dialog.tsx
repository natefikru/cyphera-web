'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Form validation schema
const formSchema = z.object({
  name: z.string().min(1, 'Wallet name is required'),
  blockchains: z.array(z.string()).min(1, 'At least one blockchain is required'),
});

type FormValues = z.infer<typeof formSchema>;

// Available blockchains
const BLOCKCHAINS = [
  { value: 'MATIC-AMOY', label: 'Polygon (Amoy Testnet)' },
  { value: 'ETH-SEPOLIA', label: 'Ethereum (Sepolia Testnet)' },
  { value: 'ARB-SEPOLIA', label: 'Arbitrum (Sepolia Testnet)' },
  { value: 'BASE-SEPOLIA', label: 'Base (Sepolia Testnet)' },
];

interface CreateCircleWalletDialogProps {
  /**
   * Optional callback when a wallet is created
   */
  onWalletCreated?: () => Promise<void>;
}

export function CreateCircleWalletDialog({ onWalletCreated }: CreateCircleWalletDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const { client } = useCircleSDK();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      blockchains: ['MATIC-AMOY'],
    },
  });

  const handleCreateWallet = async (data: FormValues) => {
    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsCreating(true);
      const circleApi = new CircleAPI();

      // Create a unique idempotency key
      const idempotencyKey = uuidv4();

      // Create wallet with Circle API
      const createResponse = await circleApi.createWallets({
        idempotency_key: idempotencyKey,
        blockchains: data.blockchains,
        metadata: [
          {
            name: data.name,
            ref_id: idempotencyKey,
          },
        ],
      });

      if (createResponse && createResponse.challenge_id) {
        // Execute the challenge to complete wallet creation
        await new Promise<void>((resolve, reject) => {
          client.execute(createResponse.challenge_id, (error) => {
            if (error) {
              console.error('Wallet creation failed:', error);
              reject(error);
            } else {
              // Challenge completed successfully
              resolve();
            }
          });
        });

        // Wallet creation was successful
        toast({
          title: 'Wallet Created',
          description: `${data.name} wallet has been created successfully`,
        });

        setIsOpen(false);
        form.reset();

        // Call the callback if provided
        await onWalletCreated?.();

        // Force a refresh to show the new wallet
        router.refresh();
      } else {
        throw new Error('Failed to create wallet challenge');
      }
    } catch (error) {
      console.error('Error creating wallet:', error);
      toast({
        title: 'Wallet Creation Failed',
        description: 'There was an error creating your wallet',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Circle Wallet
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Circle Wallet</DialogTitle>
          <DialogDescription>
            Create a new user-controlled wallet on your preferred blockchain.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleCreateWallet)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Name</FormLabel>
                  <FormControl>
                    <Input placeholder="My Circle Wallet" {...field} />
                  </FormControl>
                  <FormDescription>A friendly name for your wallet</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="blockchains"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Blockchain</FormLabel>
                  <Select
                    onValueChange={(value) => field.onChange([value])}
                    defaultValue={field.value[0]}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a blockchain" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {BLOCKCHAINS.map((blockchain) => (
                        <SelectItem key={blockchain.value} value={blockchain.value}>
                          {blockchain.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>Select the blockchain for your wallet</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Create Wallet'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
