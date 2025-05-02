'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { useCircleSDK } from '@/hooks/use-circle-sdk';
import { CircleAPI } from '@/services/cyphera-api/circle';
import { Loader2, ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { SetupPinDialog } from './setup-pin-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import type { CircleUserData, InitializeUserRequest } from '@/services/cyphera-api/circle';
import type { UserRequestContext } from '@/services/cyphera-api/api';

/** Type for the status update callback */
interface CircleInitializationStatus {
  isInitialized: boolean;
  isPinEnabled: boolean;
}

/**
 * Props for InitializeCircleUser component
 */
interface InitializeCircleUserProps {
  workspaceId: string;
  /** Callback triggered when initialization status is checked or updated */
  onStatusUpdate?: (status: CircleInitializationStatus) => void;
}

/**
 * InitializeCircleUser component
 *
 * Checks if the user is initialized with Circle and guides them through
 * the initialization process if needed.
 */
export function InitializeCircleUser({
  workspaceId,
  onStatusUpdate, // Destructure the new prop
}: InitializeCircleUserProps) {
  const [isInitialized, setIsInitialized] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isPinSetupOpen, setIsPinSetupOpen] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [userData, setUserData] = useState<CircleUserData | null>(null);
  const { toast } = useToast();
  const { client, isInitialized: isSDKInitialized } = useCircleSDK();

  // Helper to create UserRequestContext
  const getUserRequestContext = (): UserRequestContext | null => {
    if (!workspaceId) {
      console.error('Missing workspaceId for context');
      return null;
    }
    // Add account_id and user_id if available/needed by getAPIContext
    return {
      workspace_id: workspaceId,
    };
  };

  // Call the callback in useEffect and checkUserInitialization
  useEffect(() => {
    if (isSDKInitialized) {
      checkUserInitialization();
    } else {
      // Report not initialized if SDK isn't ready
      onStatusUpdate?.({ isInitialized: false, isPinEnabled: false });
    }
  }, [isSDKInitialized, retryCount]);

  const checkUserInitialization = async () => {
    let status: CircleInitializationStatus = { isInitialized: false, isPinEnabled: false };
    if (!isSDKInitialized) {
      onStatusUpdate?.(status);
      return;
    }
    try {
      const context = getUserRequestContext();
      if (!context) {
        setErrorMessage('Cannot check status: missing user token or workspace ID.');
        onStatusUpdate?.(status);
        return;
      }
      setIsChecking(true);
      setErrorMessage(null);
      const circleApi = new CircleAPI();
      try {
        const userResponse = await circleApi.getUserByToken(context);
        if (userResponse?.data?.user) {
          const user = userResponse.data.user;
          const pinEnabled = user.pinStatus === 'ENABLED';
          setIsInitialized(true);
          status = { isInitialized: true, isPinEnabled: pinEnabled };
          setUserData(user as unknown as CircleUserData);
        } else {
          setIsInitialized(false);
          status = { isInitialized: false, isPinEnabled: false };
        }
      } catch (error: any) {
        console.log('Assuming user not initialized due to error:', error);
        setIsInitialized(false);
        status = { isInitialized: false, isPinEnabled: false };
        if (error?.status !== 404) {
          setErrorMessage('Failed to check user status. ' + (error.message || ''));
        }
      }
    } catch (error) {
      console.error('Error checking initialization:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to check user initialization status. Please try again.'
      );
      setIsInitialized(false);
      status = { isInitialized: false, isPinEnabled: false };
    } finally {
      setIsChecking(false);
      onStatusUpdate?.(status);
    }
  };

  // Handle retrying the check
  const handleRetryCheck = () => {
    setRetryCount((prev) => prev + 1);
  };

  // Handle initializing a user
  const handleInitializeUser = async () => {
    if (!isSDKInitialized || !client) {
      toast({
        title: 'Error',
        description: 'SDK not initialized. Please refresh the page and try again.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const context = getUserRequestContext();
      if (!context) {
        toast({
          title: 'Error',
          description: 'Missing user token or workspace ID for initialization.',
          variant: 'destructive',
        });
        return;
      }

      setIsInitializing(true);
      setErrorMessage(null);
      const circleApi = new CircleAPI();

      // Generate a unique idempotency key
      const idempotencyKey = uuidv4();

      // Prepare the request body
      const initRequestBody: InitializeUserRequest = {
        idempotency_key: idempotencyKey,
        blockchains: ['ETH-TESTNET-SEPOLIA', 'MATIC-AMOY'] as string[], // TEMP: Hardcoded for now
        account_type: 'SCA', // Or your desired account type
      };

      // Call the service method with context and request body
      const initResponse = await circleApi.initializeUser(context, initRequestBody);

      if (initResponse && initResponse.data && initResponse.data.challengeId) {
        // Open the PIN setup dialog with the challenge ID
        setChallengeId(initResponse.data.challengeId);

        // Create mock userData for PIN setup
        // This is a minimal implementation to satisfy the type requirements
        setUserData({
          id: '',
          createDate: new Date().toISOString(),
          pinStatus: 'UNSET',
          status: 'ACTIVE',
          securityQuestionStatus: 'UNSET',
          isPinSetUp: false,
          pinDetails: {
            failedAttempts: 0,
            lockedDate: '',
            lockedExpiryDate: '',
            lastLockOverrideDate: '',
          },
          securityQuestionDetails: {
            failedAttempts: 0,
            lockedDate: '',
            lockedExpiryDate: '',
            lastLockOverrideDate: '',
          },
        });

        setIsPinSetupOpen(true);
      } else {
        throw new Error('Invalid response from user initialization');
      }
    } catch (error) {
      console.error('Error initializing user:', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to initialize user. Please try again later.'
      );
      toast({
        title: 'Initialization Failed',
        description: error instanceof Error ? error.message : 'Failed to initialize user',
        variant: 'destructive',
      });
    } finally {
      setIsInitializing(false);
    }
  };

  // Handle PIN setup completion
  const handlePinSetupComplete = () => {
    setIsPinSetupOpen(false);
    toast({
      title: 'Success',
      description: 'Your Circle wallet has been initialized successfully!',
    });
    setIsInitialized(true);

    // Report status update after completion
    onStatusUpdate?.({ isInitialized: true, isPinEnabled: true });
  };

  if (isChecking) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Checking Circle Wallet Status</CardTitle>
          <CardDescription>
            Please wait while we check your initialization status...
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center py-6 gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <Skeleton className="h-4 w-3/4 rounded-lg" />
          <Skeleton className="h-4 w-1/2 rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (errorMessage) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
            Error Checking Wallet Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive" className="mb-4">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
          <p className="text-sm text-muted-foreground mb-4">
            We encountered a problem checking your Circle wallet status. This might be due to:
          </p>
          <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground mb-4">
            <li>A temporary network issue</li>
            <li>The Circle API being temporarily unavailable</li>
            <li>Your authentication token may have expired</li>
          </ul>
        </CardContent>
        <CardFooter>
          <Button onClick={handleRetryCheck} className="w-full gap-2">
            <RefreshCw className="h-4 w-4" />
            Retry
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (isInitialized) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-green-500" />
            Circle Wallet Initialized
          </CardTitle>
          <CardDescription>
            Your Circle wallet is ready to use. You can now create wallets and perform transactions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-900 dark:text-green-300">
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>Wallet Security</AlertTitle>
            <AlertDescription>
              Your Circle wallet is protected by a PIN. Always keep your PIN secure and never share
              it with anyone.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Initialize Circle Wallet</CardTitle>
        <CardDescription>
          You need to initialize your Circle wallet to create wallets and perform transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground mb-4">This is a one-time process that will:</p>
        <ul className="list-disc pl-5 text-sm space-y-1 text-muted-foreground mb-4">
          <li>Create a secure Circle user profile</li>
          <li>Set up a PIN for transaction security</li>
          <li>Allow you to create programmable wallets</li>
        </ul>

        <p className="text-sm text-muted-foreground mb-2">Supported blockchain networks:</p>
        {/* TODO: Fetch networks dynamically and display them */}
        {/*
        <div className="flex flex-wrap gap-2 mb-4">
          {Array.from(TESTNET_BLOCKCHAINS).map((blockchain) => {
            // Split the ID into readable parts
            const parts = blockchain.split('-');
            const primaryPart = parts[0]; // ETH, MATIC, etc.

            return (
              <TooltipProvider key={blockchain}>
                <Tooltip>
                  <TooltipTrigger>
                    <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary">
                      {primaryPart}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{blockchain}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            );
          })}
        </div>
        */}
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary">
            ETH
          </span>
          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary">
            MATIC
          </span>
          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary">
            ARB
          </span>
          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary/10 text-primary">
            BASE
          </span>
          <span className="text-xs text-muted-foreground">(Testnets)</span>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleInitializeUser} disabled={isInitializing} className="w-full">
          {isInitializing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Initializing...
            </>
          ) : (
            'Initialize Circle Wallet'
          )}
        </Button>
      </CardFooter>

      {/* PIN Setup Dialog */}
      <SetupPinDialog
        open={isPinSetupOpen}
        onOpenChange={setIsPinSetupOpen}
        onComplete={handlePinSetupComplete}
        challengeId={challengeId || undefined}
        userData={userData!}
      />
    </Card>
  );
}
