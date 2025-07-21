# Backend Gas Configuration Usage Guide

This guide shows how to use the new dynamic gas configuration from the backend in your Cyphera Web application.

## Overview

The backend now provides comprehensive gas configuration for each network, including:

- Base fee and priority fee multipliers
- Gas limits for different operation types (deployment, token transfers)
- Priority levels (slow, standard, fast)
- Network performance metrics

## Key Functions

### 1. Get Gas Configuration for a Network

```typescript
import { getGasConfig } from '@/lib/web3/dynamic-networks';

// Get full gas configuration
const gasConfig = await getGasConfig(chainId);
if (gasConfig) {
  console.log('Base fee multiplier:', gasConfig.base_fee_multiplier);
  console.log('Deployment gas limit:', gasConfig.deployment_gas_limit);
  console.log('Supports EIP-1559:', gasConfig.supports_eip1559);
}
```

### 2. Get Gas Prices by Priority

```typescript
import { getGasForPriority } from '@/lib/web3/dynamic-networks';

// Get gas prices for different priorities
const standardGas = await getGasForPriority(chainId, 'standard');
const fastGas = await getGasForPriority(chainId, 'fast');
const slowGas = await getGasForPriority(chainId, 'slow');

// Use in transaction
if (standardGas) {
  const tx = {
    to: address,
    value: amount,
    maxFeePerGas: standardGas.maxFeePerGas,
    maxPriorityFeePerGas: standardGas.maxPriorityFeePerGas,
  };
}
```

### 3. Get Operation-Specific Gas Limits

```typescript
import { getDeploymentGasLimit, getTokenTransferGasLimit } from '@/lib/web3/dynamic-networks';

// Get gas limit for smart account deployment
const deploymentLimit = await getDeploymentGasLimit(chainId);

// Get gas limit for token transfers
const transferLimit = await getTokenTransferGasLimit(chainId);
```

## Usage Examples

### Example 1: Smart Account Deployment with Priority

```typescript
import { deploySmartAccountWithUserOperation } from '@/lib/web3/utils/smart-account-deployment';

// Deploy with fast priority for urgent transactions
const txHash = await deploySmartAccountWithUserOperation(
  smartAccountAddress,
  chainId,
  web3AuthProvider,
  'fast' // Priority level: 'slow' | 'standard' | 'fast'
);
```

### Example 2: Gas Priority Selector Component

```typescript
import { GasPrioritySelector } from '@/components/public/gas-priority-selector';

function MyTransactionForm() {
  const [gasPriority, setGasPriority] = useState<GasPriority>('standard');

  return (
    <>
      <GasPrioritySelector
        chainId={84532} // Base Sepolia
        onPriorityChange={setGasPriority}
        defaultPriority="standard"
      />

      <Button onClick={() => submitTransaction(gasPriority)}>
        Send Transaction
      </Button>
    </>
  );
}
```

### Example 3: Estimating Transaction Costs

```typescript
import { getGasForPriority, getGasConfig } from '@/lib/web3/dynamic-networks';
import { formatEther } from 'viem';

async function estimateTransactionCost(chainId: number, gasLimit: bigint) {
  const gasConfig = await getGasConfig(chainId);
  if (!gasConfig) return null;

  const estimates = {};

  for (const priority of ['slow', 'standard', 'fast'] as const) {
    const gasPrices = await getGasForPriority(chainId, priority);
    if (gasPrices) {
      const cost = gasLimit * gasPrices.maxFeePerGas;
      estimates[priority] = {
        cost: formatEther(cost),
        timeEstimate: calculateTimeEstimate(gasConfig.average_block_time_ms, priority),
      };
    }
  }

  return estimates;
}

function calculateTimeEstimate(avgBlockTime: number, priority: GasPriority): string {
  const blockMultipliers = {
    slow: 10, // May take ~10 blocks
    standard: 3, // May take ~3 blocks
    fast: 1, // Usually in next block
  };

  const estimatedMs = avgBlockTime * blockMultipliers[priority];
  const seconds = Math.round(estimatedMs / 1000);

  if (seconds < 60) return `~${seconds} seconds`;
  return `~${Math.round(seconds / 60)} minutes`;
}
```

### Example 4: Dynamic Gas Adjustment

```typescript
import { getGasConfig, getGasForPriority } from '@/lib/web3/dynamic-networks';

async function getAdjustedGasPrice(chainId: number, priority: GasPriority) {
  const gasConfig = await getGasConfig(chainId);
  const basePrices = await getGasForPriority(chainId, priority);

  if (!gasConfig || !basePrices) return null;

  // Apply multipliers from backend
  const adjustedMaxFee =
    (basePrices.maxFeePerGas * BigInt(Math.round(gasConfig.base_fee_multiplier * 100))) / 100n;

  const adjustedPriorityFee =
    (basePrices.maxPriorityFeePerGas *
      BigInt(Math.round(gasConfig.priority_fee_multiplier * 100))) /
    100n;

  // Apply peak hours multiplier if during peak time
  const isPeakHours = new Date().getHours() >= 14 && new Date().getHours() <= 22;
  if (isPeakHours && gasConfig.peak_hours_multiplier > 1) {
    return {
      maxFeePerGas:
        (adjustedMaxFee * BigInt(Math.round(gasConfig.peak_hours_multiplier * 100))) / 100n,
      maxPriorityFeePerGas: adjustedPriorityFee,
    };
  }

  return {
    maxFeePerGas: adjustedMaxFee,
    maxPriorityFeePerGas: adjustedPriorityFee,
  };
}
```

### Example 5: Network-Aware Gas Configuration

```typescript
import { getNetworkConfig, getGasConfig } from '@/lib/web3/dynamic-networks';

async function getOptimalGasSettings(chainId: number) {
  const network = await getNetworkConfig(chainId);
  const gasConfig = await getGasConfig(chainId);

  if (!network || !gasConfig) return null;

  // Different strategies based on network type
  if (network.chain.testnet) {
    // Testnet: Use standard settings, no need to optimize
    return getGasForPriority(chainId, 'standard');
  }

  // Layer 2 networks (Arbitrum, Optimism, Base)
  if ([42161, 10, 8453].includes(chainId)) {
    // L2s have lower fees, can use standard
    return getGasForPriority(chainId, 'standard');
  }

  // Ethereum mainnet - optimize for cost
  if (chainId === 1) {
    // Check if gas oracle is available for dynamic pricing
    if (gasConfig.gas_oracle_url) {
      return fetchDynamicGasPrice(gasConfig.gas_oracle_url);
    }
    // Otherwise use slow priority to save costs
    return getGasForPriority(chainId, 'slow');
  }

  // Default to standard
  return getGasForPriority(chainId, 'standard');
}
```

## Integration with Existing Components

### Update Web3AuthDelegationButton

The `Web3AuthDelegationButton` can be updated to support gas priority:

```typescript
// In web3auth-delegation-button.tsx
interface Web3AuthDelegationButtonProps {
  // ... existing props
  gasPriority?: GasPriority;
}

// In the proceedWithSubscription function
const txHash = await deploySmartAccountWithUserOperation(
  smartAccountAddress,
  currentChainId,
  web3Auth.provider,
  gasPriority // Pass the priority
);
```

### Update Product Payment Flow

When processing payments, use the appropriate gas settings:

```typescript
// Get gas config for the payment network
const gasConfig = await getGasConfig(paymentNetwork.chain_id);
const tokenTransferLimit = await getTokenTransferGasLimit(paymentNetwork.chain_id);

// Use priority based on user preference or amount
const priority = paymentAmount > parseEther('100') ? 'fast' : 'standard';
const gasPrices = await getGasForPriority(paymentNetwork.chain_id, priority);
```

## Benefits of Backend Gas Configuration

1. **Centralized Management**: Update gas settings across all clients from the backend
2. **Network-Specific Optimization**: Different settings for L1, L2, and sidechains
3. **Dynamic Pricing**: Support for gas oracles and real-time adjustments
4. **User Choice**: Offer different priority levels for transactions
5. **Cost Optimization**: Apply multipliers and limits to prevent overpaying
6. **Future-Proof**: Easy to add new networks without frontend changes

## Migration Checklist

When migrating existing code to use the new gas configuration:

- [ ] Replace hardcoded gas values with `getGasForPriority()` calls
- [ ] Update deployment functions to accept priority parameter
- [ ] Add gas priority selector to user-facing forms
- [ ] Use network-specific gas limits from backend
- [ ] Implement gas estimation with multiple priority options
- [ ] Add loading states while fetching gas configuration
- [ ] Handle fallbacks when gas config is not available
- [ ] Test with different networks and priority levels

## Error Handling

Always provide fallbacks when gas configuration is not available:

```typescript
const gasPrices = await getGasForPriority(chainId, priority);
if (!gasPrices) {
  // Fallback to hardcoded values
  console.warn('Gas config not available, using defaults');
  return {
    maxFeePerGas: parseEther('0.00000005'), // 50 gwei
    maxPriorityFeePerGas: parseEther('0.000000002'), // 2 gwei
  };
}
```
