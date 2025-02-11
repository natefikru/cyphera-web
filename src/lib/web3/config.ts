import { createConfig, http } from 'wagmi';
import { polygon } from 'viem/chains';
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

export const config = createConfig({
  chains: [polygon],
  transports: {
    [polygon.id]: http(),
  },
  connectors: [
    walletConnect({
      projectId,
      metadata,
      showQrModal: false,
    }),
  ],
});
