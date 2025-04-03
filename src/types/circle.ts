import { CircleUserControlledWalletsClient } from '@circle-fin/user-controlled-wallets';

/**
 * Circle User Controlled Wallet types
 */

export interface CircleWalletResponse {
  id: string;
  wallet_address: string;
  created_at: number;
  is_primary: boolean;
  nickname?: string;
  last_used_at?: number;
}

export interface CircleContext {
  client: CircleUserControlledWalletsClient | undefined;
  isAuthenticated: boolean;
}

export interface CircleProviderProps {
  children: React.ReactNode;
}

export interface CircleWalletChallenge {
  challengeId: string;
}
