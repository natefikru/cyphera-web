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
import { Loader2, Plus, AlertCircle } from 'lucide-react';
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
import { Alert, AlertDescription } from '@/components/ui/alert';

// Form validation schema
const formSchema = z.object({
  name: z
    .string()
    .min(1, 'Wallet name is required')
    .max(30, 'Wallet name must be 30 characters or less'),
  blockchains: z.array(z.string()).min(1, 'At least one blockchain is required'),
});

type FormValues = z.infer<typeof formSchema>;

// Available blockchains
const BLOCKCHAINS = [
  // Testnets
  { value: 'MATIC-MUMBAI', label: 'Polygon (Mumbai Testnet)', isTestnet: true },
  { value: 'MATIC-AMOY', label: 'Polygon (Amoy Testnet)', isTestnet: true },
  { value: 'ETH-SEPOLIA', label: 'Ethereum (Sepolia Testnet)', isTestnet: true },
  { value: 'ETH-HOLESKY', label: 'Ethereum (Holesky Testnet)', isTestnet: true },
  { value: 'ARB-SEPOLIA', label: 'Arbitrum (Sepolia Testnet)', isTestnet: true },
  { value: 'AVAX-FUJI', label: 'Avalanche (Fuji Testnet)', isTestnet: true },
  { value: 'BASE-SEPOLIA', label: 'Base (Sepolia Testnet)', isTestnet: true },
  { value: 'NOBLE-TESTNET', label: 'Noble (Testnet)', isTestnet: true },
  // Mainnets
  { value: 'MATIC', label: 'Polygon (Mainnet)', isTestnet: false },
  { value: 'ETH', label: 'Ethereum (Mainnet)', isTestnet: false },
  { value: 'ARB', label: 'Arbitrum (Mainnet)', isTestnet: false },
  { value: 'AVAX', label: 'Avalanche (Mainnet)', isTestnet: false },
  { value: 'BASE', label: 'Base (Mainnet)', isTestnet: false },
  { value: 'NOBLE', label: 'Noble (Mainnet)', isTestnet: false },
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { client, isAuthenticated } = useCircleSDK();
  const { toast } = useToast();
  const router = useRouter();

  // Organize blockchains by testnet/mainnet for the dropdown
  const testnetBlockchains = BLOCKCHAINS.filter((bc) => bc.isTestnet);
  const mainnetBlockchains = BLOCKCHAINS.filter((bc) => !bc.isTestnet);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      blockchains: ['MATIC-MUMBAI'], // Default to Mumbai testnet
    },
  });

  // Reset form and error state when dialog opens/closes
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
      setErrorMessage(null);
    }
    setIsOpen(open);
  };

  const handleCreateWallet = async (data: FormValues) => {
    if (!client) {
      toast({
        title: 'SDK Not Ready',
        description: 'Circle SDK is not initialized',
        variant: 'destructive',
      });
      return;
    }

    if (!isAuthenticated) {
      toast({
        title: 'Not Authenticated',
        description: 'You must initialize your Circle user first',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsCreating(true);
      setErrorMessage(null);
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

      // Set a more user-friendly error message
      const errorMsg =
        error instanceof Error ? error.message : 'There was an error creating your wallet';

      setErrorMessage(errorMsg);

      toast({
        title: 'Wallet Creation Failed',
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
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

        {errorMessage && (
          <Alert variant="destructive" className="mt-2">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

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
                      <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
                        Testnets
                      </div>
                      {testnetBlockchains.map((blockchain) => (
                        <SelectItem key={blockchain.value} value={blockchain.value}>
                          {blockchain.label}
                        </SelectItem>
                      ))}
                      <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground mt-2">
                        Mainnets
                      </div>
                      {mainnetBlockchains.map((blockchain) => (
                        <SelectItem key={blockchain.value} value={blockchain.value}>
                          {blockchain.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Select the blockchain for your wallet. We recommend using a testnet for
                    development.
                  </FormDescription>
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
