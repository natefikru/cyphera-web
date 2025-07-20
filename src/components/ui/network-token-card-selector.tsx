'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Check, Zap, Globe, Coins } from 'lucide-react';
import type { NetworkWithTokensResponse } from '@/types/network';

interface NetworkTokenCardSelectorProps {
  networks: NetworkWithTokensResponse[];
  selectedNetworkId?: string;
  selectedTokenId?: string;
  onNetworkSelect: (networkId: string) => void;
  onTokenSelect: (tokenId: string) => void;
  disabled?: boolean;
  className?: string;
}

export function NetworkTokenCardSelector({
  networks,
  selectedNetworkId,
  selectedTokenId,
  onNetworkSelect,
  onTokenSelect,
  disabled = false,
  className,
}: NetworkTokenCardSelectorProps) {
  const [step, setStep] = useState<'network' | 'token'>('network');

  const selectedNetwork = networks.find((n) => n.network.id === selectedNetworkId);
  const availableTokens = selectedNetwork?.tokens || [];

  const handleNetworkSelect = (networkId: string) => {
    onNetworkSelect(networkId);
    setStep('token');
  };

  const handleTokenSelect = (tokenId: string) => {
    onTokenSelect(tokenId);
  };

  const resetToNetworkSelection = () => {
    setStep('network');
    onTokenSelect(''); // Clear token selection
  };

  return (
    <div className={cn('space-y-4', className)}>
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
          {selectedNetwork && <Check className="h-4 w-4" />}
        </div>
        <div className="h-px bg-border flex-1" />
        <div
          className={cn(
            'flex items-center gap-1',
            step === 'token' && selectedNetwork
              ? 'text-blue-600 font-medium'
              : 'text-muted-foreground'
          )}
        >
          <Coins className="h-4 w-4" />
          <span>Choose Token</span>
          {selectedTokenId && <Check className="h-4 w-4" />}
        </div>
      </div>

      {/* Network Selection */}
      {step === 'network' && (
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Select Payment Network</h4>
          <div className="grid grid-cols-1 gap-3">
            {networks.map((network) => (
              <Card
                key={network.network.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:shadow-md',
                  selectedNetworkId === network.network.id
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                    : 'hover:border-blue-200'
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
                      {selectedNetworkId === network.network.id && (
                        <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Token Selection */}
      {step === 'token' && selectedNetwork && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm">Choose Payment Token</h4>
            <Button variant="ghost" size="sm" onClick={resetToNetworkSelection} className="text-xs">
              Change Network
            </Button>
          </div>

          {/* Selected Network Summary */}
          <Card className="bg-gray-50 dark:bg-gray-900">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 text-sm">
                <Globe className="h-4 w-4 text-blue-600" />
                <span className="font-medium">{selectedNetwork.network.name}</span>
                <Badge variant="outline" className="text-xs">
                  {selectedNetwork.network.is_testnet ? 'Testnet' : 'Mainnet'}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-3">
            {availableTokens.map((token) => (
              <Card
                key={token.id}
                className={cn(
                  'cursor-pointer transition-all duration-200 hover:shadow-md',
                  selectedTokenId === token.id
                    ? 'border-green-500 bg-green-50 dark:bg-green-950'
                    : 'hover:border-green-200'
                )}
                onClick={() => !disabled && handleTokenSelect(token.id)}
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
                        <p className="text-sm text-muted-foreground">{token.decimals} decimals</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {selectedTokenId === token.id && (
                        <div className="w-6 h-6 rounded-full bg-green-600 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Selection Summary */}
      {selectedNetwork && selectedTokenId && (
        <Card className="bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-sm">Payment Option Selected</p>
                <p className="text-sm text-muted-foreground">
                  {availableTokens.find((t) => t.id === selectedTokenId)?.symbol} on{' '}
                  {selectedNetwork.network.name}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
