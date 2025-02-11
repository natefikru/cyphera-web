import { createConfig, http } from 'wagmi';
import { polygon, base } from 'viem/chains';
import type { Chain } from 'viem';
import { walletConnect } from 'wagmi/connectors';

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID!;

if (!projectId) {
  throw new Error('NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not defined');
}

const metadata = {
  name: 'Cyphera',
  description: 'Web3 Subscription Platform',
  url: typeof window !== 'undefined' ? window.location.origin : '',
  icons: ['https://cypherapay.com/logo.png'],
};

// Define supported chain IDs
export const SUPPORTED_CHAIN_IDS = [polygon.id, base.id] as const;
export type SupportedChainId = (typeof SUPPORTED_CHAIN_IDS)[number];

// Map of chain IDs to their respective chains
export const supportedChains: Record<SupportedChainId, Chain> = {
  [polygon.id]: polygon,
  [base.id]: base,
};

export const config = createConfig({
  chains: [polygon, base],
  transports: {
    [polygon.id]: http(),
    [base.id]: http(),
  },
  connectors: [
    walletConnect({
      projectId,
      metadata,
      showQrModal: false,
    }),
  ],
});
