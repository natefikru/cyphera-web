'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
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
import { useToast } from '@/components/ui/use-toast';
import { Plus, AlertCircle, Loader2 } from 'lucide-react';
import { NetworkType, NetworkResponse } from '@/types/api';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useRouter } from 'next/navigation';

// Helper function to validate Ethereum address
const isValidEthereumAddress = (address: string): boolean => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

// Form validation schema
const addWalletSchema = z.object({
  wallet_address: z
    .string()
    .min(1, 'Wallet address is required')
    .regex(/^0x[a-fA-F0-9]{40}$/, {
      message: '',
    })
    .transform((val) => val.toLowerCase()),
  nickname: z.string().optional(),
  network_id: z.string().min(1, 'Network is required'),
});

type AddWalletFormData = z.infer<typeof addWalletSchema>;

interface AddWalletDialogProps {
  onWalletCreated?: () => Promise<void>;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AddWalletDialog({
  onWalletCreated,
  isOpen: controlledIsOpen,
  onOpenChange,
}: AddWalletDialogProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const { toast } = useToast();
  const [isValidating, setIsValidating] = useState(false);
  const [networks, setNetworks] = useState<NetworkResponse[]>([]);
  const [isNetworksLoading, setIsNetworksLoading] = useState(false);
  const router = useRouter();

  // Determine if we're using controlled or uncontrolled state
  const isControlled = controlledIsOpen !== undefined && onOpenChange !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const handleOpenChange = (open: boolean) => {
    if (isControlled) {
      onOpenChange(open);
    } else {
      setInternalIsOpen(open);
    }

    // Load networks when dialog opens
    if (open && networks.length === 0) {
      fetchNetworks();
    }
  };

  const form = useForm<AddWalletFormData>({
    resolver: zodResolver(addWalletSchema),
    defaultValues: {
      wallet_address: '',
      nickname: '',
      network_id: '',
    },
    mode: 'onChange', // Enable real-time validation
  });

  const watchedAddress = form.watch('wallet_address');
  const isAddressValid = isValidEthereumAddress(watchedAddress);

  const fetchNetworks = async () => {
    try {
      setIsNetworksLoading(true);
      const response = await fetch('/api/networks');

      if (!response.ok) {
        throw new Error('Failed to fetch networks');
      }

      const data = await response.json();
      // Filter to only active networks
      const activeNetworks = data.filter((network: NetworkResponse) => network.active);
      console.log('Networks fetched:', activeNetworks);
      setNetworks(activeNetworks);
    } catch (error) {
      console.error('Error fetching networks:', error);
      toast({
        title: 'Error',
        description: 'Failed to load networks. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsNetworksLoading(false);
    }
  };

  // Fetch networks when component mounts
  useEffect(() => {
    if (isOpen && networks.length === 0) {
      fetchNetworks();
    }
  }, [isOpen]);

  const onSubmit = async (data: AddWalletFormData) => {
    try {
      setIsValidating(true);

      if (!isValidEthereumAddress(data.wallet_address)) {
        toast({
          title: 'Invalid Address',
          description: 'Please enter a valid Ethereum address.',
          variant: 'destructive',
        });
        return;
      }

      // Find the selected network to get its type
      const selectedNetwork = networks.find((network) => network.id === data.network_id);

      if (!selectedNetwork) {
        toast({
          title: 'Invalid Network',
          description: 'Please select a valid network.',
          variant: 'destructive',
        });
        return;
      }

      // Rename 'nickname' to 'name' to match API expectations
      const fullData = {
        wallet_address: data.wallet_address,
        name: data.nickname || '', // Use nickname as name, provide empty string if undefined
        network_id: data.network_id,
        network_type: selectedNetwork.network_type.toLowerCase() as NetworkType,
        wallet_type: 'wallet', // Hardcoded
        is_primary: false, // Hardcoded
        verified: false, // Hardcoded
      };

      // Log the data being sent to the API
      console.log('[connect-wallet-dialog] Sending data:', JSON.stringify(fullData, null, 2));

      const response = await fetch('/api/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fullData),
      });

      if (!response.ok) {
        throw new Error('Failed to add wallet');
      }

      const wallet = await response.json();

      // Show success message
      toast({
        title: 'Success',
        description: `Wallet ${wallet.name || wallet.wallet_address} added successfully`,
      });

      // Trigger parent callback if provided
      if (onWalletCreated) {
        await onWalletCreated();
      }

      // Force a router refresh to update the page data
      router.refresh();

      // Close dialog and reset form after a small delay to ensure refresh has started
      setTimeout(() => {
        handleOpenChange(false);
        form.reset();
      }, 100);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to add wallet. Please try again.';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      {/* Only render DialogTrigger when not controlled externally */}
      {!isControlled && (
        <DialogTrigger asChild>
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Connect Wallet
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Connect a Wallet</DialogTitle>
          <DialogDescription>Connect a wallet to start accepting payments.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="wallet_address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Address</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        placeholder="0x..."
                        {...field}
                        className={cn(
                          'font-mono',
                          watchedAddress &&
                            !isAddressValid &&
                            'border-red-500 focus-visible:ring-red-500',
                          watchedAddress &&
                            isAddressValid &&
                            'border-green-500 focus-visible:ring-green-500'
                        )}
                      />
                      {watchedAddress && !isAddressValid && (
                        <AlertCircle className="h-4 w-4 text-red-500 absolute right-3 top-3" />
                      )}
                    </div>
                  </FormControl>
                  <FormDescription>
                    Enter your Ethereum wallet address (0x followed by 40 characters)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="nickname"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nickname (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="My Main Wallet" {...field} />
                  </FormControl>
                  <FormDescription>A friendly name for this wallet</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="network_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Network</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a network" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {isNetworksLoading ? (
                        <div className="flex items-center justify-center p-2">
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Loading networks...
                        </div>
                      ) : networks.length === 0 ? (
                        <div className="p-2 text-center text-muted-foreground">
                          No networks available
                        </div>
                      ) : (
                        networks.map((network) => (
                          <SelectItem key={network.id} value={network.id}>
                            {network.name} ({network.type})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <FormDescription>The blockchain network this wallet is on</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="submit" disabled={!isAddressValid || isValidating || isNetworksLoading}>
                {isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  'Connect Wallet'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
