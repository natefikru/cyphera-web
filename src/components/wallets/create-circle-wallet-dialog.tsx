'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Plus, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { NetworkResponse } from '@/types/api';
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
import { SetupPinDialog } from './setup-pin-dialog';
import { CircleUserData } from '@/services/cyphera-api/circle';

// Zod schema for validating Circle user response
const circleUserDataSchema = z.object({
  createDate: z.string(),
  id: z.string(),
  pinDetails: z.object({
    failedAttempts: z.number(),
    lastLockOverrideDate: z.string(),
    lockedDate: z.string(),
    lockedExpiryDate: z.string(),
  }),
  pinStatus: z.string(),
  securityQuestionDetails: z.object({
    failedAttempts: z.number(),
    lastLockOverrideDate: z.string(),
    lockedDate: z.string(),
    lockedExpiryDate: z.string(),
  }),
  securityQuestionStatus: z.string(),
  status: z.string(),
});

// Form validation schema
const formSchema = z.object({
  name: z
    .string()
    .min(1, 'Wallet name is required')
    .max(30, 'Wallet name must be 30 characters or less'),
  blockchains: z.array(z.string()).min(1, 'At least one blockchain is required'),
});

type FormValues = z.infer<typeof formSchema>;

interface CreateCircleWalletDialogProps {
  /**
   * Optional callback when a wallet is created
   */
  onWalletCreated?: () => Promise<void>;
  /**
   * Whether the dialog is open (controlled component)
   */
  isOpen?: boolean;
  /**
   * Handle open state changes (controlled component)
   */
  onOpenChange?: (open: boolean) => void;
}

export function CreateCircleWalletDialog({
  onWalletCreated,
  isOpen: controlledIsOpen,
  onOpenChange,
}: CreateCircleWalletDialogProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [networks, setNetworks] = useState<NetworkResponse[]>([]);
  const [isNetworksLoading, setIsNetworksLoading] = useState(false);
  const [isPinSetupOpen, setIsPinSetupOpen] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<FormValues | null>(null);
  const [savedUserToken, setSavedUserToken] = useState<string>('');
  const [validatedUserData, setValidatedUserData] = useState<CircleUserData | null>(null);
  const { client, isAuthenticated, authenticateUser } = useCircleSDK();
  const { toast } = useToast();
  const router = useRouter();

  // Determine if we're using controlled or uncontrolled state
  const isControlled = controlledIsOpen !== undefined && onOpenChange !== undefined;
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  // Fetch networks from the backend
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

  // Filter networks into mainnet and testnet
  const testnetNetworks = networks.filter((network) => !network.type.includes('mainnet'));
  const mainnetNetworks = networks.filter((network) => network.type.includes('mainnet'));

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      blockchains: [],
    },
  });

  // Load networks when dialog opens
  useEffect(() => {
    if (isOpen && networks.length === 0) {
      fetchNetworks();
    }
  }, [isOpen]);

  // Reset form and error state when dialog opens/closes
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      form.reset();
      setErrorMessage(null);
    } else if (networks.length === 0) {
      fetchNetworks();
    }

    if (isControlled) {
      onOpenChange(open);
    } else {
      setInternalIsOpen(open);
    }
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

    if (data.blockchains.length === 0) {
      toast({
        title: 'No Blockchain Selected',
        description: 'Please select at least one blockchain',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsCreating(true);
      setErrorMessage(null);

      // Store the validated user response
      const validatedUserToken = '';

      // First, create a Circle user with PIN authentication if not already authenticated
      if (!isAuthenticated) {
        setIsCreatingUser(true);

        // Generate a unique external user ID
        const externalUserId = uuidv4();

        try {
          // Create the Circle user through our API endpoint
          const response = await fetch('/api/circle/users', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ external_user_id: externalUserId }),
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create Circle user');
          }

          const userResponse = await response.json();

          // Validate the user response using the schema
          try {
            const validatedResponse = circleUserDataSchema.parse(userResponse) as CircleUserData;

            // Store the validated user data
            setValidatedUserData(validatedResponse);

            // Step 2: Request a user token using the user ID
            const circleUserId = validatedResponse.id;

            const tokenResponse = await fetch(`/api/circle/users/${circleUserId}/token`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
            });

            if (!tokenResponse.ok) {
              const tokenErrorData = await tokenResponse.json();
              throw new Error(tokenErrorData.error || 'Failed to create user token');
            }

            const tokenData = await tokenResponse.json();

            // Store the token for later use
            const validatedUserToken = tokenData.data.userToken;
            const encryptionKey = tokenData.data.encryptionKey;

            // Initialize the Circle SDK with the user token
            await authenticateUser(validatedUserToken, encryptionKey);

            // Save the token for later use in wallet creation
            setSavedUserToken(validatedUserToken);

            // Check PIN status and handle accordingly
            if (validatedResponse.pinStatus === 'LOCKED') {
              toast({
                title: 'PIN Locked',
                description: 'Your PIN is currently locked. Please try again later.',
                variant: 'destructive',
              });
              handleOpenChange(false);
              setIsCreating(false);
              setIsCreatingUser(false);
              return;
            }

            // Store the form data for after PIN setup
            setPendingFormData(data);

            if (validatedResponse.pinStatus === 'UNSET') {
              // Close the wallet creation dialog first
              handleOpenChange(false);

              // Then open the PIN setup dialog
              setTimeout(() => {
                setIsPinSetupOpen(true);
              }, 100);

              // Stop here until PIN setup is complete
              setIsCreating(false);
              setIsCreatingUser(false);
              return;
            }

            // If PIN is already enabled, continue with wallet creation
            if (validatedResponse.pinStatus === 'ENABLED') {
              await createWalletAfterPinSetup(data, validatedUserToken);
              return;
            }

            // Handle unexpected PIN status
            throw new Error(`Unexpected PIN status: ${validatedResponse.pinStatus}`);
          } catch (validationError) {
            console.error('Invalid Circle user response:', validationError);
            throw new Error('Invalid user response format from API');
          }
        } catch (userError) {
          console.error('Error creating Circle user:', userError);
          const userErrorMsg =
            userError instanceof Error ? userError.message : 'Failed to create Circle user';
          setErrorMessage(userErrorMsg);
          throw new Error(userErrorMsg);
        } finally {
          setIsCreatingUser(false);
        }
      }

      // If we have pending form data and PIN setup is complete, continue with wallet creation
      await createWalletAfterPinSetup(data, validatedUserToken);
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

  // Separate function to create wallet after PIN setup
  const createWalletAfterPinSetup = async (data: FormValues, validatedUserToken: string) => {
    try {
      setIsCreating(true);

      // Get the selected network
      const selectedNetworkId = data.blockchains[0];
      const selectedNetwork = networks.find((network) => network.id === selectedNetworkId);

      if (!selectedNetwork) {
        throw new Error('Selected network not found');
      }

      // Get Circle blockchain ID directly from network object
      const circleBlockchainId = selectedNetwork.circle_network_type;

      if (!circleBlockchainId) {
        throw new Error('Selected network does not have a Circle blockchain ID');
      }

      // Create a unique idempotency key
      const idempotencyKey = uuidv4();

      // Create the request payload
      const walletPayload: {
        idempotency_key: string;
        blockchains: string[];
        user_token?: string;
        metadata: Array<{
          name: string;
          ref_id: string;
        }>;
      } = {
        idempotency_key: idempotencyKey,
        blockchains: [circleBlockchainId],
        metadata: [
          {
            name: data.name,
            ref_id: idempotencyKey,
          },
        ],
      };

      // Add user_token to payload if available
      if (validatedUserToken) {
        walletPayload.user_token = validatedUserToken;
      }

      console.log('walletPayload', walletPayload);
      console.log('validatedUserToken', validatedUserToken);

      // Create wallet through our API endpoint
      const walletResponse = await fetch('/api/circle/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(walletPayload),
      });

      if (!walletResponse.ok) {
        const errorData = await walletResponse.json();
        throw new Error(errorData.error || 'Failed to create wallet');
      }

      const createResponse = await walletResponse.json();

      if (createResponse && createResponse.challenge_id) {
        // Execute the challenge to complete wallet creation
        await new Promise<void>((resolve, reject) => {
          if (!client) {
            reject(new Error('Circle SDK client is not initialized'));
            return;
          }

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

        handleOpenChange(false);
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
      throw error;
    } finally {
      setIsCreating(false);
    }
  };

  // Handle PIN setup completion
  const handlePinSetupComplete = async () => {
    // After PIN setup is complete, continue with wallet creation if we have pending data
    if (pendingFormData) {
      try {
        if (!savedUserToken) {
          toast({
            title: 'User Token Missing',
            description: 'Circle user token is required for wallet creation',
            variant: 'destructive',
          });
          return;
        }

        await createWalletAfterPinSetup(pendingFormData, savedUserToken);
        setPendingFormData(null);
      } catch (error) {
        console.error('Error creating wallet after PIN setup:', error);
        const errorMsg =
          error instanceof Error ? error.message : 'There was an error creating your wallet';
        setErrorMessage(errorMsg);
        toast({
          title: 'Wallet Creation Failed',
          description: errorMsg,
          variant: 'destructive',
        });

        // Reopen wallet dialog to show the error
        handleOpenChange(true);
      }
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        {/* Only render DialogTrigger when not controlled externally */}
        {!isControlled && (
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Circle Wallet
            </Button>
          </DialogTrigger>
        )}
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
                          <>
                            {testnetNetworks.length > 0 && (
                              <>
                                <div className="px-2 py-1.5 text-sm font-medium text-muted-foreground">
                                  Testnets
                                </div>
                                {testnetNetworks.map((network) => (
                                  <SelectItem key={network.id} value={network.id}>
                                    {network.name} ({network.circle_network_type || network.type})
                                  </SelectItem>
                                ))}
                              </>
                            )}

                            {mainnetNetworks.length > 0 && (
                              <>
                                <div
                                  className={`px-2 py-1.5 text-sm font-medium text-muted-foreground ${testnetNetworks.length > 0 ? 'mt-2' : ''}`}
                                >
                                  Mainnets
                                </div>
                                {mainnetNetworks.map((network) => (
                                  <SelectItem key={network.id} value={network.id}>
                                    {network.name} ({network.circle_network_type || network.type})
                                  </SelectItem>
                                ))}
                              </>
                            )}

                            {testnetNetworks.length === 0 && mainnetNetworks.length === 0 && (
                              <div className="p-2 text-center text-muted-foreground">
                                No networks available
                              </div>
                            )}
                          </>
                        )}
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
                <Button type="submit" disabled={isCreating || isNetworksLoading || isCreatingUser}>
                  {isCreatingUser ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating User...
                    </>
                  ) : isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Wallet...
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

      {/* PIN Setup Dialog */}
      {validatedUserData && (
        <SetupPinDialog
          open={isPinSetupOpen}
          onOpenChange={setIsPinSetupOpen}
          onComplete={handlePinSetupComplete}
          userData={validatedUserData}
        />
      )}
    </>
  );
}
