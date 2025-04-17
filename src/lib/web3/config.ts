import { createConfig, http } from 'wagmi';
import { sepolia } from 'wagmi/chains';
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

// Get Infura API key from environment variable
const INFURA_API_KEY = process.env.NEXT_PUBLIC_INFURA_API_KEY || '';

// Infura RPC URL for Sepolia
const sepoliaRpcUrl = `https://sepolia.infura.io/v3/${INFURA_API_KEY}`;

// Create a simpler transport with just the URL
const sepoliaTransport = http(sepoliaRpcUrl);

export const config = createConfig({
  chains: [sepolia],
  transports: {
    [sepolia.id]: sepoliaTransport,
  },
  connectors: [metaMaskConnector],
});
