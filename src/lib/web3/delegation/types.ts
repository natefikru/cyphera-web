import type { DelegationStruct as MetaMaskDelegationStruct } from '@metamask-private/delegator-core-viem';

// Subscription types that match the Go backend
export interface SubscribeRequest {
  subscriber_address: string;
  product_token_id: string;
  delegation: MetaMaskDelegationStruct;
}
