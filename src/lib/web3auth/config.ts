import { Web3AuthOptions } from '@web3auth/modal';
import { WEB3AUTH_NETWORK } from '@web3auth/base';

// Validate environment variables
export function validateWeb3AuthConfig(): boolean {
  const clientId = process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID;

  if (!clientId) {
    console.error('NEXT_PUBLIC_WEB3AUTH_CLIENT_ID is required');
    return false;
  }

  // Basic client ID validation
  if (clientId.length < 10) {
    console.error('NEXT_PUBLIC_WEB3AUTH_CLIENT_ID appears to be invalid');
    return false;
  }

  console.log('Web3Auth configuration validated successfully');
  return true;
}

// Web3Auth configuration
export const web3AuthOptions: Web3AuthOptions | any = {
  clientId: process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID || '',
  web3AuthNetwork: WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
  uiConfig: {
    appName: 'Cyphera Web',
    mode: 'light',
    logoLight: 'https://web3auth.io/images/web3authlog.png',
    logoDark: 'https://web3auth.io/images/web3authlogodark.png',
    defaultLanguage: 'en',
    loginGridCol: 3,
    primaryButton: 'externalLogin',
  },
};

// Supported networks configuration
export const supportedNetworks = [
  // Ethereum Mainnet
  {
    chainId: '0x1',
    chainName: 'Ethereum Mainnet',
    rpcUrls: ['https://rpc.ankr.com/eth'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://etherscan.io'],
  },
  // Ethereum Sepolia Testnet
  {
    chainId: '0xaa36a7',
    chainName: 'Ethereum Sepolia Testnet',
    rpcUrls: ['https://rpc.ankr.com/eth_sepolia'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://sepolia.etherscan.io'],
  },
  // Polygon Mainnet
  {
    chainId: '0x89',
    chainName: 'Polygon Mainnet',
    rpcUrls: ['https://rpc.ankr.com/polygon'],
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    blockExplorerUrls: ['https://polygonscan.com'],
  },
  // Polygon Amoy Testnet
  {
    chainId: '0x13882',
    chainName: 'Polygon Amoy Testnet',
    rpcUrls: ['https://rpc.ankr.com/polygon_amoy'],
    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
    blockExplorerUrls: ['https://amoy.polygonscan.com'],
  },
  // Base Mainnet
  {
    chainId: '0x2105',
    chainName: 'Base Mainnet',
    rpcUrls: ['https://mainnet.base.org'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://basescan.org'],
  },
  // Base Sepolia Testnet
  {
    chainId: '0x14a34',
    chainName: 'Base Sepolia Testnet',
    rpcUrls: ['https://sepolia.base.org'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://sepolia.basescan.org'],
  },
  // Arbitrum One
  {
    chainId: '0xa4b1',
    chainName: 'Arbitrum One',
    rpcUrls: ['https://arb1.arbitrum.io/rpc'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://arbiscan.io'],
  },
  // Arbitrum Sepolia Testnet
  {
    chainId: '0x66eee',
    chainName: 'Arbitrum Sepolia Testnet',
    rpcUrls: ['https://sepolia-rollup.arbitrum.io/rpc'],
    nativeCurrency: { name: 'Ethereum', symbol: 'ETH', decimals: 18 },
    blockExplorerUrls: ['https://sepolia.arbiscan.io'],
  },
];

// Network-specific bundler configuration
export const getBundlerConfig = (chainId: string) => {
  const bundlerUrls: Record<string, string> = {
    '0x1': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ETHEREUM || '',
    '0xaa36a7': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_SEPOLIA || '',
    '0x89': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_POLYGON || '',
    '0x13882': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_POLYGON_AMOY || '',
    '0x2105': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_BASE || '',
    '0x14a34': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_BASE_SEPOLIA || '',
    '0xa4b1': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ARBITRUM || '',
    '0x66eee': process.env.NEXT_PUBLIC_WEB3AUTH_BUNDLER_URL_ARBITRUM_SEPOLIA || '',
  };

  const paymasterUrls: Record<string, string> = {
    '0x1': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_ETHEREUM || '',
    '0xaa36a7': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_SEPOLIA || '',
    '0x89': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_POLYGON || '',
    '0x13882': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_POLYGON_AMOY || '',
    '0x2105': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_BASE || '',
    '0x14a34': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_BASE_SEPOLIA || '',
    '0xa4b1': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_ARBITRUM || '',
    '0x66eee': process.env.NEXT_PUBLIC_WEB3AUTH_PAYMASTER_URL_ARBITRUM_SEPOLIA || '',
  };

  return {
    bundlerUrl: bundlerUrls[chainId],
    paymasterConfig: {
      url: paymasterUrls[chainId],
      sponsorshipPolicyId: `sp_cyphera_${chainId}_policy`,
    },
  };
};

// Login adapter configuration for social logins
export const loginMethods = {
  google: {
    name: 'Google',
    showOnModal: true,
  },
  discord: {
    name: 'Discord',
    showOnModal: true,
  },
  twitter: {
    name: 'Twitter',
    showOnModal: true,
  },
  facebook: {
    name: 'Facebook',
    showOnModal: true,
  },
  github: {
    name: 'GitHub',
    showOnModal: true,
  },
  email_passwordless: {
    name: 'Email',
    showOnModal: true,
  },
  sms_passwordless: {
    name: 'SMS',
    showOnModal: true,
  },
};

// Export types for TypeScript
export type SupportedNetwork = (typeof supportedNetworks)[0];
