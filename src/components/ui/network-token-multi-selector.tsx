'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Zap, Globe, Coins, Plus } from 'lucide-react';
import type { NetworkWithTokensResponse } from '@/types/network';

interface SelectedToken {
  network_id: string;
  token_id: string;
  network_name: string;
  token_symbol: string;
  token_name: string;
  is_gas_token: boolean;
}

interface NetworkTokenMultiSelectorProps {
  networks: NetworkWithTokensResponse[];
  selectedTokens: SelectedToken[];
  onTokensChange: (tokens: SelectedToken[]) => void;
  disabled?: boolean;
  className?: string;
}

export function NetworkTokenMultiSelector({
  networks,
  selectedTokens,
  onTokensChange,
  disabled = false,
  className,
}: NetworkTokenMultiSelectorProps) {
  const [step, setStep] = useState<'network' | 'token'>('network');
  const [currentNetworkId, setCurrentNetworkId] = useState<string>('');

  const currentNetwork = networks.find((n) => n.network.id === currentNetworkId);
  const availableTokens = currentNetwork?.tokens || [];

  // Check if a token is already selected
  const isTokenSelected = (networkId: string, tokenId: string) => {
    return selectedTokens.some((t) => t.network_id === networkId && t.token_id === tokenId);
  };

  const handleNetworkSelect = (networkId: string) => {
    setCurrentNetworkId(networkId);
    setStep('token');
  };

  const handleTokenToggle = (tokenId: string) => {
    if (!currentNetwork) return;

    const tokenInfo = availableTokens.find((t) => t.id === tokenId);
    if (!tokenInfo) return;

    const isSelected = isTokenSelected(currentNetworkId, tokenId);

    if (isSelected) {
      // Remove token
      const updated = selectedTokens.filter(
        (t) => !(t.network_id === currentNetworkId && t.token_id === tokenId)
      );
      onTokensChange(updated);
    } else {
      // Add token
      const newToken: SelectedToken = {
        network_id: currentNetworkId,
        token_id: tokenId,
        network_name: currentNetwork.network.name,
        token_symbol: tokenInfo.symbol,
        token_name: tokenInfo.name,
        is_gas_token: tokenInfo.gas_token,
      };
      onTokensChange([...selectedTokens, newToken]);
    }
  };

  const resetToNetworkSelection = () => {
    setStep('network');
    setCurrentNetworkId('');
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-sm">
          Choose Payment Options
          {selectedTokens.length > 0 && (
            <span className="ml-2 text-green-600 font-normal">
              ({selectedTokens.length} selected)
            </span>
          )}
        </h4>
        {step === 'token' && (
          <Button variant="ghost" size="sm" onClick={resetToNetworkSelection} className="text-xs">
            Choose Different Network
          </Button>
        )}
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2 text-sm">
        <div
          className={cn(
            'flex items-center gap-1',
            step === 'network' ? 'text-blue-600 font-medium' : 'text-green-600'
          )}
        >
          <Globe className="h-4 w-4" />
          <span>Choose Network</span>
          {currentNetworkId && <Check className="h-4 w-4" />}
        </div>
        <div className="h-px bg-border flex-1" />
        <div
          className={cn(
            'flex items-center gap-1',
            step === 'token' && currentNetworkId
              ? 'text-blue-600 font-medium'
              : 'text-muted-foreground'
          )}
        >
          <Coins className="h-4 w-4" />
          <span>Choose Tokens</span>
        </div>
      </div>

      {/* Network Selection */}
      {step === 'network' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3">
            {networks.map((network) => (
              <Card
                key={network.network.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:shadow-md hover:border-blue-200'
                )}
                onClick={() => !disabled && handleNetworkSelect(network.network.id)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                        <Globe className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <h5 className="font-medium">{network.network.name}</h5>
                        <p className="text-sm text-muted-foreground">
                          {network.network.is_testnet ? 'Testnet' : 'Mainnet'} •{' '}
                          {network.tokens.length} tokens
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {network.network.is_testnet && (
                        <Badge variant="secondary" className="text-xs">
                          Testnet
                        </Badge>
                      )}
                      <Plus className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Token Selection */}
      {step === 'token' && currentNetwork && (
        <div className="space-y-3">
          {/* Selected Network Summary */}
          <Card className="bg-gray-50 dark:bg-gray-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm">
                <Globe className="h-4 w-4 text-blue-600" />
                <span className="font-medium">{currentNetwork.network.name}</span>
                <Badge variant="outline" className="text-xs">
                  {currentNetwork.network.is_testnet ? 'Testnet' : 'Mainnet'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-3">
            {availableTokens.map((token) => {
              const isSelected = isTokenSelected(currentNetworkId, token.id);
              return (
                <Card
                  key={token.id}
                  className={cn(
                    'cursor-pointer transition-all duration-200 hover:shadow-md',
                    isSelected
                      ? 'border-green-500 bg-green-50 dark:bg-green-950'
                      : 'hover:border-green-200'
                  )}
                  onClick={() => !disabled && handleTokenToggle(token.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                          {token.gas_token ? (
                            <Zap className="h-5 w-5 text-white" />
                          ) : (
                            <Coins className="h-5 w-5 text-white" />
                          )}
                        </div>
                        <div>
                          <h5 className="font-medium flex items-center gap-2">
                            {token.name} ({token.symbol})
                            {token.gas_token && (
                              <Badge variant="secondary" className="text-xs">
                                Gas Token
                              </Badge>
                            )}
                          </h5>
                          <p className="text-sm text-muted-foreground">Available for payments</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isSelected ? (
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                            >
                              Selected
                            </Badge>
                            <div className="w-6 h-6 rounded-full bg-green-600 flex items-center justify-center">
                              <Check className="h-4 w-4 text-white" />
                            </div>
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-gray-300 flex items-center justify-center">
                            <Plus className="h-4 w-4 text-gray-400" />
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
