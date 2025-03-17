import { type Address, type Hex } from 'viem';
import type {
  DelegationStruct as MetaMaskDelegationStruct,
  CaveatStruct as MetaMaskCaveatStruct
} from '@metamask-private/delegator-core-viem';

// Re-export the types from the MetaMask delegation toolkit
export type CaveatStruct = MetaMaskCaveatStruct;
export type DelegationStruct = MetaMaskDelegationStruct;

// Additional types for our application
export interface ExecutionStruct {
  target: Address;
  value: bigint;
  callData: Hex;
}

export interface Call {
  to: Address;
  data: Hex;
}

export interface FactoryArgs {
  factory: Address;
  factoryData: Hex;
}

export enum Implementation {
  Hybrid = 'Hybrid',
} 