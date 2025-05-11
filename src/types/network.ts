import type { TokenResponse } from './token';

const NetworkType = {
  EVM: 'evm',
  SOLANA: 'solana',
} as const;
export type NetworkType = (typeof NetworkType)[keyof typeof NetworkType];

// NetworkResponse represents the standardized API response for network operations
export interface NetworkResponse {
  id: string;
  object: string;
  name: string;
  type: string;
  chain_id: number; // int32
  network_type: string;
  circle_network_type: string;
  block_explorer_url?: string;
  is_testnet: boolean;
  active: boolean;
  created_at: number; // int64
  updated_at: number; // int64
  tokens?: TokenResponse[];
}

// CreateNetworkRequest represents the request body for creating a network
export interface CreateNetworkRequest {
  name: string;
  type: string;
  network_type: string;
  circle_network_type: string;
  block_explorer_url?: string;
  chain_id: number; // int32
  is_testnet: boolean;
  active: boolean;
}

// UpdateNetworkRequest represents the request body for updating a network
export interface UpdateNetworkRequest {
  name?: string;
  type?: string;
  network_type?: string;
  circle_network_type?: string;
  block_explorer_url?: string;
  chain_id?: number; // int32
  is_testnet?: boolean;
  active?: boolean;
}

// ListNetworksResponse represents the paginated response for network list operations
export interface ListNetworksResponse {
  object: string;
  data: NetworkResponse[];
}

// NetworkWithTokensResponse represents a network with its associated tokens
export interface NetworkWithTokensResponse {
  network: NetworkResponse;
  tokens: TokenResponse[];
}

// ListNetworksWithTokensResponse represents the response for listing networks with tokens
export interface ListNetworksWithTokensResponse {
  object: string;
  data: NetworkWithTokensResponse[];
}
