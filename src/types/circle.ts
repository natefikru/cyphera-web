import { W3SSdk } from '@circle-fin/w3s-pw-web-sdk';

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
  client: W3SSdk | undefined;
  isAuthenticated: boolean;
}

export interface CircleProviderProps {
  children: React.ReactNode;
}

export interface CircleWalletChallenge {
  challengeId: string;
}
