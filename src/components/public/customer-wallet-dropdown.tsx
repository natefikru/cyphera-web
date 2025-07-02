'use client';

import { useState, useEffect } from 'react';
import { useWeb3Auth, useWeb3AuthUser } from '@web3auth/modal/react';
import { useAccount } from 'wagmi';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Wallet, 
  Copy, 
  ExternalLink, 
  Settings, 
  LogOut,
  CheckCircle,
  Circle,
  Eye,
  Send,
  History
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { formatAddress } from '@/lib/utils/circle';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface CustomerWalletDropdownProps {
  className?: string;
}

export function CustomerWalletDropdown({ className = '' }: CustomerWalletDropdownProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [web3AuthAddress, setWeb3AuthAddress] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Web3Auth hooks
  const { web3Auth, isConnected } = useWeb3Auth();
  const { userInfo } = useWeb3AuthUser();

  // Wagmi hook for account info
  const { address: wagmiAddress } = useAccount();

  // Get wallet address from Web3Auth provider
  useEffect(() => {
    async function getWeb3AuthAddress() {
      if (isConnected && web3Auth?.provider) {
        try {
          const accounts = await web3Auth.provider.request({
            method: "eth_accounts",
          }) as string[];
          
          if (accounts && Array.isArray(accounts) && accounts.length > 0) {
            setWeb3AuthAddress(accounts[0]);
          }
        } catch (error) {
          console.error('❌ Failed to get address from Web3Auth provider:', error);
        }
      } else if (!isConnected) {
        setWeb3AuthAddress(null);
      }
      setIsLoading(false);
    }

    getWeb3AuthAddress();
  }, [isConnected, web3Auth?.provider]);

  // Use Web3Auth address as primary, fallback to Wagmi address
  const walletAddress = web3AuthAddress || wagmiAddress;

  const handleCopyAddress = () => {
    if (walletAddress) {
      navigator.clipboard.writeText(walletAddress);
      toast({
        title: "Address Copied",
        description: "Wallet address copied to clipboard",
      });
    }
  };

  const handleViewOnExplorer = () => {
    if (walletAddress) {
      // For now, defaulting to Ethereum mainnet explorer
      // This should be updated based on the current network
      const explorerUrl = `https://etherscan.io/address/${walletAddress}`;
      window.open(explorerUrl, '_blank');
    }
  };

  const handleLogout = async () => {
    try {
      // Call customer logout endpoint
      await fetch('/api/auth/customer/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      // Redirect to home page
      window.location.href = '/';
    } catch (error) {
      console.error('❌ Logout failed:', error);
      toast({
        title: "Logout Failed",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
        <span className="text-sm text-gray-600">Loading wallet...</span>
      </div>
    );
  }

  // Not connected state
  if (!isConnected || !walletAddress) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Circle className="h-4 w-4 text-gray-400" />
        <span className="text-sm text-gray-600">Wallet Not Connected</span>
      </div>
    );
  }

  return (
    <div className={`flex items-center ${className}`}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="flex items-center gap-2 h-9">
            {/* Connection Status Indicator */}
            <CheckCircle className="h-4 w-4 text-green-500" />
            
            {/* Wallet Address */}
            <span className="font-mono text-sm">
              {formatAddress(walletAddress)}
            </span>
            
            {/* Wallet Icon */}
            <Wallet className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent align="end" className="w-64">
          {/* User Info Section */}
          {userInfo && (
            <>
              <div className="flex items-center gap-3 p-3">
                {userInfo.profileImage ? (
                  <Image
                    src={userInfo.profileImage}
                    alt="Profile"
                    width={32}
                    height={32}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                    <Wallet className="h-4 w-4 text-purple-600" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {userInfo.name || 'Customer'}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {userInfo.email}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
            </>
          )}

          {/* Wallet Info Section */}
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500">WALLET ADDRESS</span>
              <Badge variant="secondary" className="text-xs">
                <CheckCircle className="h-3 w-3 mr-1 text-green-500" />
                Connected
              </Badge>
            </div>
            <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-md">
              <code className="text-xs font-mono flex-1 truncate">
                {walletAddress}
              </code>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={handleCopyAddress}
              >
                <Copy className="h-3 w-3" />
              </Button>
            </div>
          </div>

          <DropdownMenuSeparator />

          {/* Wallet Actions */}
          <DropdownMenuLabel>Wallet Actions</DropdownMenuLabel>
          
          <DropdownMenuItem onClick={() => router.push('/customers/wallet')}>
            <Eye className="h-4 w-4 mr-2" />
            View Wallet Details
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={handleViewOnExplorer}>
            <ExternalLink className="h-4 w-4 mr-2" />
            View on Explorer
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => router.push('/customers/wallet?tab=send')}>
            <Send className="h-4 w-4 mr-2" />
            Send Funds
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => router.push('/customers/wallet?tab=history')}>
            <History className="h-4 w-4 mr-2" />
            Transaction History
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Settings and Logout */}
          <DropdownMenuItem onClick={() => router.push('/customers/settings')}>
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={handleLogout} className="text-red-600">
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
} 