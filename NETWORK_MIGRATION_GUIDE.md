# Network Configuration Migration Guide

## Overview

This document outlines the required backend changes to support dynamic network configuration in the Cyphera Web platform. Currently, network information is hardcoded in multiple frontend locations, creating maintenance challenges and limiting flexibility. This migration will centralize all network configuration in the database, making it available through the API.

## Current State

### Backend API Response (GET /networks)

The backend currently returns a `NetworkWithTokensResponse` struct containing:

- Basic network information (id, name, chain_id, type, etc.)
- Array of tokens associated with the network
- Limited metadata (block_explorer_url, is_testnet, active status)

### Frontend Hardcoded Networks

The frontend currently has hardcoded support for:

- Ethereum Mainnet (chainId: 1)
- Ethereum Sepolia (chainId: 11155111)
- Base Mainnet (chainId: 8453)
- Base Sepolia (chainId: 84532)

Additional networks referenced but not fully configured:

- Polygon Amoy (chainId: 80002)
- Avalanche Fuji (chainId: 43113)
- Arbitrum Sepolia (chainId: 421614)

## Required Backend Changes

### 1. Extend Network Model

Add the following fields to the network database table:

**RPC Configuration:**

- `rpc_url` - Primary RPC endpoint URL (with environment variable support)
- `fallback_rpc_urls` - Array of backup RPC endpoints

**Native Currency Information:**

- `native_currency_name` - Full name (e.g., "Ethereum")
- `native_currency_symbol` - Symbol (e.g., "ETH")
- `native_currency_decimals` - Decimal places (usually 18)

**Display Information:**

- `logo_url` - Network logo for UI display
- `display_name` - User-friendly network name
- `chain_namespace` - Chain type (e.g., "eip155")

**Feature Flags:**

- `supports_account_abstraction` - Whether AA is supported
- `supports_circle_wallets` - Circle wallet compatibility
- `supports_gasless_transactions` - Gasless transaction support

**Third-Party Services:**

- `pimlico_enabled` - Whether Pimlico is available
- `pimlico_chain_name` - Pimlico-specific chain identifier

**Explorer Configuration:**

- `transaction_explorer_format` - URL format for transactions
- `address_explorer_format` - URL format for addresses

### 2. Update API Response Structure

Transform the flat database model into a structured API response with:

- Nested `native_currency` object
- Nested `features` object for feature flags
- Nested `third_party_config` object for service configurations
- Optional `explorer_config` object

### 3. Database Seed Data

Populate the database with complete network configurations for:

**Ethereum Mainnet (Chain ID: 1)**

- RPC URL using Infura with environment variable
- Full native currency details
- All features enabled
- Pimlico configuration

**Ethereum Sepolia (Chain ID: 11155111)**

- Testnet configuration
- Circle network type: "ETH-SEPOLIA"
- All features enabled

**Base Mainnet (Chain ID: 8453)**

- Public RPC endpoint
- No Circle wallet support
- Custom logo URL

**Base Sepolia (Chain ID: 84532)**

- Testnet configuration
- Circle network type: "BASE-SEPOLIA"
- All features enabled

### 4. Token Configuration Updates

Ensure each network has proper token entries, especially USDC:

- Ethereum Sepolia USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`
- Base Sepolia USDC: `0x036CbD53842c5426634e7929541eC2318f3dCF7e`
- Include all token metadata (decimals, name, symbol)

### 5. Environment Variable Handling

Implement RPC URL processing to replace placeholders:

- Support `${VARIABLE_NAME}` syntax in RPC URLs
- Replace with actual environment values at runtime
- Apply to both primary and fallback RPC URLs

### 6. Database Migration

Create migration scripts to:

- Add new columns with appropriate data types
- Set default values for existing records
- Create indexes on frequently queried fields (active, is_testnet, chain_id)

### 7. API Versioning

Implement versioning strategy:

- Keep existing `/api/networks` endpoint unchanged
- Create new `/api/v2/networks` endpoint with enhanced structure
- Allow frontend to migrate gradually

## Frontend Integration Points

Once these backend changes are implemented, the frontend will:

1. Remove all hardcoded network configurations
2. Dynamically build network configurations from API responses
3. Use enhanced network data for all Web3 operations
4. Support new networks without code changes

## Migration Timeline

### Phase 1: Backend Updates (Week 1-2)

- Extend database schema
- Update API endpoints
- Seed initial network data
- Test API responses

### Phase 2: Frontend Integration (Week 3-4)

- Create network configuration builder
- Replace hardcoded configs with dynamic ones
- Update components to use API data
- Test all network operations

### Phase 3: Validation & Cleanup (Week 5)

- End-to-end testing
- Remove deprecated code
- Update documentation
- Deploy to staging

## Success Criteria

1. All network configuration comes from the backend API
2. New networks can be added without frontend code changes
3. Network-specific features are properly flagged and respected
4. All existing functionality continues to work
5. Performance is not degraded

## Implementation Notes

### Backend Considerations

- Use JSONB type for arrays in PostgreSQL
- Implement proper caching for network data
- Ensure RPC URL processing is secure
- Validate all network data before serving

### Frontend Considerations

- Cache network configurations appropriately
- Handle missing or malformed network data gracefully
- Maintain backward compatibility during migration
- Create utilities to transform API data to required formats

## Additional Networks to Consider

Based on frontend references, consider adding:

- Polygon Amoy (testnet)
- Avalanche Fuji (testnet)
- Arbitrum Sepolia (testnet)
- Other chains as business requirements dictate
