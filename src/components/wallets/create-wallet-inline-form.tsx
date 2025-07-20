import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2, Wallet } from 'lucide-react';
import { CreateWalletRequest } from '@/types/wallet';
import { queryKeys } from '@/lib/hooks/use-merchant-data';

interface CreateWalletInlineFormProps {
  onWalletCreated?: (wallet: any) => void;
  onCancel?: () => void;
}

// EVM address validation regex
const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;

export function CreateWalletInlineForm({ onWalletCreated, onCancel }: CreateWalletInlineFormProps) {
  const queryClient = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [nickname, setNickname] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [errors, setErrors] = useState<{ nickname?: string; walletAddress?: string }>({});

  const validateForm = () => {
    const newErrors: { nickname?: string; walletAddress?: string } = {};

    if (!nickname.trim()) {
      newErrors.nickname = 'Nickname is required';
    }

    if (!walletAddress.trim()) {
      newErrors.walletAddress = 'Wallet address is required';
    } else if (!EVM_ADDRESS_REGEX.test(walletAddress.trim())) {
      newErrors.walletAddress =
        'Invalid EVM address format (must be 0x followed by 40 hex characters)';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateClick = async () => {
    if (!validateForm()) {
      return;
    }

    setIsCreating(true);

    try {
      const walletData: CreateWalletRequest = {
        wallet_type: 'wallet',
        network_type: 'evm',
        nickname: nickname.trim(),
        wallet_address: walletAddress.trim(),
        is_primary: false,
        verified: true,
      };

      const response = await fetch('/api/wallets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(walletData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to create wallet');
      }

      const newWallet = await response.json();

      // Reset form
      setNickname('');
      setWalletAddress('');
      setErrors({});

      // Invalidate wallets query to refresh the list
      queryClient.invalidateQueries({ queryKey: queryKeys.wallets() });

      onWalletCreated?.(newWallet);
    } catch (error) {
      console.error('Error creating wallet:', error);
      setErrors({
        walletAddress: error instanceof Error ? error.message : 'Failed to create wallet',
      });
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Card className="border-dashed border-2">
      <CardHeader className="pb-4">
        <CardTitle className="text-base flex items-center gap-2">
          <Wallet className="h-4 w-4" />
          Create New Wallet
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4">
          <div>
            <Label htmlFor="nickname">
              Wallet Nickname <span className="text-red-500">*</span>
            </Label>
            <Input
              id="nickname"
              type="text"
              placeholder="e.g., Main Receiving Wallet"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              disabled={isCreating}
              className={errors.nickname ? 'border-red-500' : ''}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateClick();
                }
              }}
            />
            {errors.nickname && <p className="text-sm text-red-500 mt-1">{errors.nickname}</p>}
          </div>

          <div>
            <Label htmlFor="walletAddress">
              Wallet Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="walletAddress"
              type="text"
              placeholder="0x1234567890abcdef..."
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              disabled={isCreating}
              className={errors.walletAddress ? 'border-red-500' : ''}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreateClick();
                }
              }}
            />
            {errors.walletAddress && (
              <p className="text-sm text-red-500 mt-1">{errors.walletAddress}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              Enter a valid EVM-compatible address (42 characters starting with 0x)
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              onClick={handleCreateClick}
              disabled={isCreating}
              className="flex items-center gap-2"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  Create Wallet
                </>
              )}
            </Button>

            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel} disabled={isCreating}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
