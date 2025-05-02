# Multi-Network Support Update Plan

## Goal

Refactor key components and utilities to dynamically support multiple blockchain networks based on data fetched from the API, removing hardcoded assumptions (especially regarding Ethereum Sepolia and its explorer). Ensure a consistent and informative user experience across different networks.

## Core Principles

1.  **Single Source of Truth:** The `/api/networks` endpoint (and the underlying database table) is the definitive source for network information, including names, chain IDs, RPC URLs, **block explorer base URLs (`block_explorer_url`)**, and testnet status.
2.  **Dynamic Data:** Components should receive network data via props (for server components) or context (`NetworkProvider`/`useNetworkContext` for client components).
3.  **Centralized Utilities:** Use the `generateExplorerLink` utility (`src/lib/utils/explorers.ts`) for all block explorer link generation.
4.  **Clear UX:** The user interface must clearly indicate the relevant network for actions, balances, transactions, and products. Network selection should be intuitive where applicable.
5.  **Network-Aware Hooks:** Client-side hooks interacting with the blockchain (e.g., fetching balances, sending transactions, interacting with smart accounts) must be aware of the currently connected/relevant `chainId`.

## Database Requirement

- **Crucial:** Ensure the `networks` table in your database has a `block_explorer_url` column (or equivalent).
- Populate this column with the correct **base URL** for the block explorer for _each_ supported network (e.g., `https://sepolia.etherscan.io`, `https://amoy.polygonscan.com`). The `generateExplorerLink` utility handles adding `/tx/...` or `/address/...`.

## File-by-File Implementation Plan

### 1. `src/lib/blockchain/constants.ts`

- [ ] **Deprecate/Remove Explorer Functions:** Mark `getExplorerUrl` and `getAddressExplorerUrl` as deprecated or remove them entirely. They rely on static data and are superseded by `generateExplorerLink`.
- [ ] **Review `CIRCLE_BLOCKCHAINS`:** Evaluate if this constant is still needed. If the API provides reliable names/symbols, this map might become redundant. Keep it only if necessary for fallback display names or symbols not provided by the API. **Do not** use its `explorerBaseUrl` values.
- [ ] **Consolidate (Optional):** If parts of `CIRCLE_BLOCKCHAINS` are kept for fallbacks, consider moving them to a more general network utility file or context to avoid a file solely for potentially outdated constants.

### 2. `src/components/public/product-payment-card.tsx`

- [ ] **Integrate Context:** Ensure the page rendering this component (`/app/p/[slug]/page.tsx` presumably) wraps it or its layout with `NetworkProvider` if not already done. Fetch the `networks` list in the parent server component and pass it to the provider.
- [ ] **Use Context Hook:** Import and use `useNetworkContext` to access `networks` and `currentNetwork`.
- [ ] **Refactor `getExplorerUrl`:** Remove the hardcoded internal `getExplorerUrl` function.
- [ ] **Implement Dynamic Explorer Link:** Generate the smart account explorer link using `generateExplorerLink(networks, currentNetwork?.chain_id, 'address', smartAccountAddress)`. Handle the case where `networks` or `currentNetwork` might be unavailable or the link returns `null`.
- [ ] **Refactor `getNetworkName`:** Remove the hardcoded function. Display the network name dynamically based on the `product` data (e.g., `product.paymentOptions[0]?.network?.name` or similar, based on your `PublicProduct` type structure). Provide a fallback if the data is missing.
- [ ] **Refactor `getTokenSymbol`:** Remove the hardcoded function. Display the token symbol dynamically from `product.paymentOptions[0]?.token?.symbol`. Provide a fallback.
- [ ] **Update Balance Hooks:**
  - Review `useUSDCBalance` and `useTokenBalance`. Ensure they accept `chainId` and `tokenAddress` as arguments or derive them from the connected wallet's context and the `product`'s requirements.
  - Pass the correct `chainId` and `tokenAddress` (for USDC or other tokens) based on the `product.paymentOptions` and the `currentNetwork` from `useNetworkContext`.
  - Fix the linter error reported for `useTokenBalance`. The arguments likely need restructuring.
- [ ] **Display Network Info:** Clearly display the network name fetched dynamically (as done for `getNetworkName` refactor).

### 3. `src/components/wallets/wallet-list.tsx`

- [ ] **Refactor `getBlockchainName`:** Remove this internal function. Use `networksMap[wallet.network_id]?.name` directly for display. Add fallback logic for wallets missing `network_id`.
- [ ] **Refactor `getExplorerUrl`:** Remove this internal function.
- [ ] **Use `generateExplorerLink`:**
  - Import `generateExplorerLink` from `@/lib/utils/explorers`.
  - Generate the explorer link using `generateExplorerLink(initialNetworks, wallet.network_id, 'address', wallet.wallet_address)`.
  - Handle potential `null` return values (e.g., disable the link).
  - Review logic for Circle wallets: If `network_id` is reliably populated from the API for Circle wallets, prefer using that. If not, the fallback logic using `getBlockchainFromCircleWalletId` might still be needed temporarily, but aim to unify using `network_id`.
- [ ] **Refactor `isTestnet`:** Remove this internal function. Use `networksMap[wallet.network_id]?.is_testnet` directly to conditionally render the "Testnet" badge.

### 4. `src/components/wallets/connect-wallet-dialog.tsx`

- [ ] **Verify Network Data Source:** Ensure the internal `/api/networks` fetch retrieves all necessary data (`id`, `name`, `network_type`, `is_testnet`, `block_explorer_url`). Consider receiving networks via props for consistency if this dialog is used within pages that already fetch networks.
- [ ] **Display Network Type:** Consider if displaying `(network.type)` in the dropdown is necessary or if just the `network.name` and a "Testnet" badge is sufficient for users.
- [ ] **Backend Check:** Ensure the `/api/wallets` POST endpoint correctly uses the provided `network_id` when creating the wallet record in the database.

### 5. `src/components/wallets/initialize-circle-user.tsx`

- [ ] **Receive/Fetch Networks:** Modify the component to receive `networks: NetworkResponse[]` as a prop or fetch them internally (passing via prop is preferred if the parent component already has them).
- [ ] **Filter Networks:** Filter the `networks` list to identify Circle-compatible blockchains required for the `initializeUser` API call (e.g., based on a flag in `NetworkResponse` or a predefined list of compatible IDs).
- [ ] **Update API Call:** Pass the filtered list of blockchain IDs (e.g., `['ETH-TESTNET-SEPOLIA', 'MATIC-AMOY']`) to `circleApi.initializeUser` instead of using the commented-out `TESTNET_BLOCKCHAINS` or temporary hardcoded values.
- [ ] **Dynamic Display:** Update the "Supported blockchain networks" display to iterate over the filtered `networks` list and show their names dynamically, removing the placeholder badges.

### 6. `src/components/wallets/create-circle-wallet-dialog.tsx`

- [ ] **Remove SDK Chain Fetch:** Remove the logic that calls `client.listSupportedChains()`.
- [ ] **Receive/Fetch Networks:** Modify the component to receive `networks: NetworkResponse[]` as a prop (filtered for Circle-compatible ones) or fetch them.
- [ ] **Update Dropdown:** Populate the "Blockchain" `Select` dropdown using the `networks` prop (`network.id` as value, `network.name` as label).
- [ ] **Verify Submitted ID:** Ensure the `blockchain` value submitted to the `/api/wallets/circle` endpoint uses the correct `network.id` from our system.

### 7. `src/components/wallets/circle-wallet-balances.tsx`

- [ ] **Receive Networks Prop:** Add `networks: NetworkResponse[]` to the component's props. The parent component will need to fetch and pass this list.
- [ ] **Remove Defunct Code:** Delete imports and usage of `getBlockchainInfo` and `getAddressExplorerUrl` from the old constants file. Fix any remaining linter errors from previous refactoring attempts.
- [ ] **Find Network:** Add logic inside the component to find the specific `NetworkResponse` object from the `networks` prop that corresponds to the `wallet` being displayed (e.g., using `getBlockchainFromCircleWalletId(wallet.circle_data?.circle_wallet_id)` to get the ID and then finding it in the `networks` array).
- [ ] **Use `generateExplorerLink`:** Replace the `getExplorerUrl` internal function. Generate the explorer link using `generateExplorerLink(networks, network?.id, 'address', wallet.wallet_address)`.
- [ ] **Dynamic Native Decimals:** Replace the hardcoded `18` for native token decimals. Get the correct decimals from the found `network` object (e.g., `network?.native_currency?.decimals`). Ensure your `NetworkResponse` type includes native currency info.
- [ ] **Dynamic Native Symbol:** Replace the `getChainNativeSymbol` internal function. Get the native symbol from the found `network` object (e.g., `network?.native_currency?.symbol`).
- [ ] **Display Network Name:** Use the `network?.name` from the found network object for display purposes (e.g., in the card title).

### 8. `src/components/products/create-product-dialog.tsx`

- [ ] **Improve New Wallet UX:**
  - When the "New Wallet" tab is selected, the user needs to specify which network this new address belongs to.
  - **Option A (Simpler):** Add a `Select` dropdown (similar to the one in `ConnectWalletDialog`) next to the "New Wallet Address" input, populated from the `networks` prop. The user selects the network _then_ enters the address.
  - **Option B (More Complex):** Try to infer the network from the `NetworkTokenSelector` component's selection _if_ only one network is chosen there. This is less explicit.
- [ ] **Update `createWallet` API Call:** Modify the `createWallet` function (and the corresponding `/api/wallets` POST endpoint if needed) to accept and store the `network_id` for the new wallet. The `network_id` should come from the new UX element added above.
- [ ] **Ensure `finalWalletId` Context:** When submitting the product, ensure the `finalWalletId` (whether existing or newly created) correctly corresponds to a wallet on one of the networks selected in `productTokens`. The backend might need validation for this.
- [ ] **Network Consistency:** Add validation (client or server-side) to ensure the selected `wallet_id` (or the network chosen for the `new_wallet_address`) matches at least one of the networks selected in the `product_tokens` field. A product's payout wallet should be on a network where it accepts payment.

### 9. `src/components/public/product-payment-card.tsx`

- [ ] **Integrate Context:** Ensure the page rendering this component (`/app/p/[slug]/page.tsx` presumably) wraps it or its layout with `NetworkProvider` if not already done. Fetch the `networks` list in the parent server component and pass it to the provider.
- [ ] **Use Context Hook:** Import and use `useNetworkContext` to access `networks` and `currentNetwork`.
- [ ] **Refactor `getExplorerUrl`:** Remove the hardcoded internal `getExplorerUrl` function.
- [ ] **Implement Dynamic Explorer Link:** Generate the smart account explorer link using `generateExplorerLink(networks, currentNetwork?.chain_id, 'address', smartAccountAddress)`. Handle the case where `networks` or `currentNetwork` might be unavailable or the link returns `null`.
- [ ] **Refactor `getNetworkName`:** Remove the hardcoded function. Display the network name dynamically based on the `product` data (e.g., `product.paymentOptions[0]?.network?.name` or similar, based on your `PublicProduct` type structure). Provide a fallback if the data is missing.
- [ ] **Refactor `getTokenSymbol`:** Remove the hardcoded function. Display the token symbol dynamically from `product.paymentOptions[0]?.token?.symbol`. Provide a fallback.
- [ ] **Update Balance Hooks:**
  - Review `useUSDCBalance` and `useTokenBalance`. Ensure they accept `chainId` and `tokenAddress` as arguments or derive them from the connected wallet's context and the `product`'s requirements.
  - Pass the correct `chainId` and `tokenAddress` (for USDC or other tokens) based on the `product.paymentOptions` and the `currentNetwork` from `useNetworkContext`.
  - Fix the linter error reported for `useTokenBalance`. The arguments likely need restructuring.
- [ ] **Display Network Info:** Clearly display the network name fetched dynamically (as done for `getNetworkName` refactor).

### 10. `src/components/public/connect-wallet-button.tsx`

- [ ] **Display Network (Optional Enhancement):**
  - Import `useNetworkContext` (ensure provider is wrapping).
  - Get `currentNetwork` from context.
  - When connected (`address` exists), display `currentNetwork?.name` alongside the truncated address (e.g., `Sepolia: 0x123...abcd`). Handle cases where context/network is unavailable.
- [ ] **Error Handling:** Review error messages from `wagmi` connect/switch functions. Ensure they clearly guide the user if a network mismatch is the cause of failure (Wagmi's default modals often handle this well).

### 11. `src/lib/web3/delegation/utils.ts`

- [ ] **Network Context for `smartAccount`:** When `createAndSignDelegation` is called, ensure the `smartAccount` instance passed to it was initialized or configured for the correct `chainId` (likely the `chainId` of the product being purchased). The calling code (e.g., in `DelegationButton`) needs to manage this.
- [ ] **Error Handling:** Enhance error handling to catch and clarify errors related to the wallet being connected to the wrong network when signing is attempted.

## Testing Strategy

- Test components with various networks (Mainnet & Testnet).
- Verify explorer links navigate correctly for different networks.
- Test balance display and updates for tokens on different networks.
- Test product creation with wallets on different networks.
- Test the public payment flow with networks other than Sepolia.
- Ensure graceful handling when network data is missing or incorrect.

## UX Considerations Summary

- Display network names clearly wherever relevant (wallet lists, product details, connection status).
- Use consistent network badges (e.g., "Testnet").
- Ensure explorer links work reliably for all configured networks.
- Provide clear feedback during network switching or if the wrong network is connected.
- Make network selection explicit and intuitive during wallet/product creation.

### 5. State Management (New Section)

#### 5.1 Network State (dApp/UI Perspective)

- **Selected Network State:**

  - **Definition:** The network the user intends to interact with or view data for within the application UI. This might temporarily differ from the network the user's wallet is currently connected to (e.g., user views Polygon data while wallet is connected to Sepolia).
  - **Management:** Likely managed within React context (`NetworkProvider`/`useNetworkContext`). The `currentNetwork` in the context could represent this _intended_ network.
  - **Persistence:** Decide if the user's _last selected_ network view should persist across sessions. Options:
    - **No Persistence:** Defaults to a primary network (e.g., the first one from the API list, or a configured default) or the network the wallet is connected to on load.
    - **LocalStorage:** Store the `chainId` of the last viewed network. Easy client-side solution.
    - **URL Parameter:** Use a query parameter (e.g., `?chainId=11155111`) to make network views shareable. Can be combined with LocalStorage for default behavior.
  - **Default:** Establish a clear default network if no persisted value or URL param is found.

- **Wallet Network State:**

  - **Source:** Primarily derived from `wagmi` hooks (`useAccount`, `useChainId`). This reflects the actual network the connected wallet is operating on.
  - **Synchronization:** The UI needs to react to changes in the wallet's network. `useNetworkContext` already uses `useChainId` for this.
  - **Mismatch Handling:** Implement clear UI indicators when the _Selected Network State_ (UI view) doesn't match the _Wallet Network State_ (connected wallet). Guide the user to switch their wallet's network if an action requires it (e.g., signing a transaction).

- **Network Switching Hooks/Functions:**

  - **Wallet Switching:** Utilize `wagmi`'s `useSwitchChain` hook for prompting the user to change their wallet's network. Wrap this in helper functions for easier use within components, potentially adding pre-switch checks or post-switch callbacks.
  - **UI View Switching:** Implement functions (perhaps exposed via `NetworkContext`) to change the _Selected Network State_ (the network being viewed in the UI), which might involve updating context state and potentially URL parameters or LocalStorage.

- **Network Status Management:**
  - **Connection Status:** Use `wagmi`'s `useAccount` (`status`, `isConnecting`, `isDisconnected`, `isReconnecting`).
  - **Chain ID:** Use `wagmi`'s `useChainId` to get the connected wallet's chain ID.
  - **Switching Status:** Use `wagmi`'s `useSwitchChain` (`status`, `error`, `isPending`) to track the progress and outcome of wallet network switch requests.
  - **Context Integration:** Expose relevant combined status information (e.g., `isWalletConnected`, `isCorrectNetwork`, `isSwitchingNetwork`) via `useNetworkContext` for easy consumption by components.

#### 5.2 User Preferences (Longer-Term/Optional)

- **Preferred Network Selection:**

  - **Concept:** Allow authenticated users to set a default network they prefer to use within the app.
  - **Storage:** Requires backend storage, likely associated with the user's profile in the database.
  - **Implementation:** Add a setting in the user profile section. Load this preference on login and use it to set the initial _Selected Network State_.
  - **Priority:** Consider if this is essential for MVP or a later enhancement.

- **Network-Specific Settings:**

  - **Concept:** Settings that might vary depending on the selected network (e.g., custom RPC endpoint overrides, different display preferences).
  - **Complexity:** Adds significant complexity. Avoid unless there's a strong, identified need. Relying on the API for network config (RPC, explorer) is generally preferred.

- **Network Switching History:**
  - **Concept:** Track the networks the user has recently switched between in the UI.
  - **Use Case:** Could potentially populate a "Recently Used Networks" list in a network selector dropdown.
  - **Implementation:** Could be managed client-side (e.g., in LocalStorage or context state).
  - **Priority:** Likely a low-priority enhancement unless specifically requested.
