import { defaultWagmiConfig } from '@web3modal/wagmi/react';
import { polygon } from 'viem/chains';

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

export const config = defaultWagmiConfig({
  chains: [polygon],
  projectId,
  metadata,
  enableWalletConnect: true, // Enable WalletConnect
  enableInjected: true, // Enable Injected (Metamask, Coinbase Wallet, etc)
  enableEIP6963: true, // Enable EIP-6963 (Wallet Detection)
});
