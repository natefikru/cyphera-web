import type { Delegation } from '@metamask/delegation-toolkit';

// Subscription types that match the Go backend
export interface SubscribeRequest {
  subscriber_address: string;
  product_token_id: string;
  delegation: Delegation;
}
