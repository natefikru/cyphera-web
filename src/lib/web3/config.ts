import { createConfig, http } from 'wagmi';
import { sepolia } from 'viem/chains';
import type { Chain } from 'viem';
import { injected } from 'wagmi/connectors';

// Define supported chain IDs
export const SUPPORTED_CHAIN_IDS = [sepolia.id] as const;
export type SupportedChainId = (typeof SUPPORTED_CHAIN_IDS)[number];

// Map of chain IDs to their respective chains
export const supportedChains: Record<SupportedChainId, Chain> = {
  [sepolia.id]: sepolia,
};

// Create a custom injected connector with specific options
const metaMaskConnector = injected({
  target: 'metaMask',
  shimDisconnect: true,
});

export const config = createConfig({
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(),
  },
  connectors: [metaMaskConnector],
});
