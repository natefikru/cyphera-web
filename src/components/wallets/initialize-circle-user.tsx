'use client';

import { useEffect, useState } from 'react';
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
import { Loader2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { SetupPinDialog } from './setup-pin-dialog';

/**
 * Component that checks if a user needs to be initialized with Circle and
 * provides a UI to complete the initialization process
 */
export function InitializeCircleUser() {
  const { toast } = useToast();
  const { client, isInitialized } = useCircleSDK();
  const [isLoading, setIsLoading] = useState(true);
  const [needsInitialization, setNeedsInitialization] = useState(false);
  const [needsPin, setNeedsPin] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isPinSetupOpen, setIsPinSetupOpen] = useState(false);

  // Check if the user is initialized with Circle
  useEffect(() => {
    const checkUserInitialization = async () => {
      if (!isInitialized || !client) {
        setIsLoading(true);
        return;
      }

      try {
        setIsLoading(true);
        const circleApi = new CircleAPI();

        // Get user details from Circle API
        const userResponse = await circleApi.getUserByToken();

        if (userResponse && userResponse.data) {
          // User exists, check if PIN is set up
          const userInfo = userResponse.data.user;
          const pinStatus = userInfo.pinStatus;

          if (pinStatus === 'ENABLED') {
            // User is fully initialized and has PIN set up
            setNeedsInitialization(false);
            setNeedsPin(false);
          } else {
            // User exists but needs PIN setup
            setNeedsInitialization(false);
            setNeedsPin(true);
          }
        } else {
          // User doesn't exist or not initialized
          setNeedsInitialization(true);
          setNeedsPin(true);
        }
      } catch (error) {
        console.error('Error checking user initialization:', error);
        setNeedsInitialization(true);
      } finally {
        setIsLoading(false);
      }
    };

    checkUserInitialization();
  }, [client, isInitialized]);

  const handleInitializeUser = async () => {
    try {
      setIsInitializing(true);
      const circleApi = new CircleAPI();

      // Create a unique idempotency key
      const idempotencyKey = uuidv4();

      // Initialize user with Circle and create wallets
      const initResponse = await circleApi.initializeUser({
        idempotency_key: idempotencyKey,
        blockchains: ['MATIC-AMOY'], // Use testnet Polygon by default
      });

      if (initResponse && initResponse.challenge_id) {
        // Open the PIN setup dialog with the challenge ID
        setIsPinSetupOpen(true);

        toast({
          title: 'User initialization started',
          description: 'Please set up your PIN to complete initialization',
        });
      } else {
        throw new Error('Failed to initialize user');
      }
    } catch (error) {
      console.error('Error initializing user:', error);
      toast({
        title: 'Initialization Failed',
        description: 'There was an error initializing your account with Circle',
        variant: 'destructive',
      });
    } finally {
      setIsInitializing(false);
    }
  };

  const handlePinSetup = async () => {
    try {
      // Get a new PIN challenge
      const circleApi = new CircleAPI();
      const pinResponse = await circleApi.createPinChallenge(uuidv4());

      if (pinResponse && pinResponse.data && pinResponse.data.challenge) {
        // Open PIN setup dialog with the challenge ID from the response
        setIsPinSetupOpen(true);
      } else {
        throw new Error('Failed to create PIN challenge');
      }
    } catch (error) {
      console.error('Error creating PIN challenge:', error);
      toast({
        title: 'PIN Setup Failed',
        description: 'There was an error initiating PIN setup',
        variant: 'destructive',
      });
    }
  };

  const handlePinSetupComplete = () => {
    setNeedsPin(false);
    setIsPinSetupOpen(false);

    toast({
      title: 'PIN Setup Complete',
      description: 'Your Circle account has been initialized successfully',
    });
  };

  // If still loading, show loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Initializing Circle Wallet</CardTitle>
          <CardDescription>Please wait while we check your Circle account status</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center py-6">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  // If user needs initialization, show initialization card
  if (needsInitialization) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Initialize Circle Wallet</CardTitle>
          <CardDescription>
            You need to initialize your Circle wallet to create user-controlled wallets
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Circle user-controlled wallets allow you to create and manage blockchain wallets with
            PIN security. This is a one-time setup process.
          </p>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handleInitializeUser} disabled={isInitializing}>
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

        {isPinSetupOpen && (
          <SetupPinDialog
            open={isPinSetupOpen}
            onOpenChange={setIsPinSetupOpen}
            onComplete={handlePinSetupComplete}
          />
        )}
      </Card>
    );
  }

  // If user only needs PIN setup
  if (needsPin) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Set Up Circle Wallet PIN</CardTitle>
          <CardDescription>You need to set up a PIN for your Circle wallet</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your PIN is used to secure your wallet operations and will be required for transactions.
          </p>
        </CardContent>
        <CardFooter className="flex justify-end">
          <Button onClick={handlePinSetup}>Set Up PIN</Button>
        </CardFooter>

        {isPinSetupOpen && (
          <SetupPinDialog
            open={isPinSetupOpen}
            onOpenChange={setIsPinSetupOpen}
            onComplete={handlePinSetupComplete}
          />
        )}
      </Card>
    );
  }

  // If user is already initialized and has PIN set up, return null
  return null;
}
