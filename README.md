# Cyphera Web - Crypto-Based Subscription Platform

Cyphera Web is a modern, Next.js-based frontend application that enables businesses to create, manage, and sell crypto-based subscription products. The platform leverages blockchain technology and Web3 capabilities to provide a seamless experience for managing digital subscriptions through crypto payments.

## 📚 Documentation

**Detailed technical documentation** with architecture diagrams and flow charts is available in the [docs/README.md](docs/README.md) file. This documentation is designed for both technical and non-technical stakeholders to understand the system architecture and user flows.

## 🚀 Features

- **Subscription Management**: Create, manage, and monetize subscription products
- **Web3 Integration**: Seamless integration with blockchain wallets and smart contracts
- **Customer Management**: Track and manage subscriber relationships
- **Multi-network Support**: Support for various blockchain networks
- **Secure Authentication**: Email verification and Supabase-powered authentication
- **Delegated Smart Account Operations**: Integration with MetaMask's Delegation Toolkit

## 📋 Prerequisites

- Node.js v18 or later
- NPM or another package manager
- MetaMask Delegation Toolkit authentication token

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone https://github.com/your-username/cyphera-web.git
cd cyphera-web
```

### 2. Set up environment variables

Copy the template environment file and update it with your values:

```bash
cp .env.template .env
```

Update the `.env` file with your specific configuration values:

```
# Supabase Configuration
SUPABASE_URL=your_supabase_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Web3/Blockchain Configuration
USDC_CONTRACT_ADDRESS=0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238
INFURA_API_KEY=your_infura_api_key_here

# Cyphera API Configuration
CYPHERA_API_BASE_URL=http://localhost:8000
CYPHERA_API_KEY=your_api_key_here
CYPHERA_DELEGATE_ADDRESS=0x0000000000000000000000000000000000000000

# Circle API Configuration
CIRCLE_API_KEY=your_circle_api_key_here
CIRCLE_APP_ID=your_circle_app_id_here
CIRCLE_API_URL=https://api.circle.com/v1/w3s

# Google Maps Configuration
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# NPM Token
NPM_TOKEN=your_npm_token_here
```

> **IMPORTANT**: The `NPM_TOKEN` is required to access the private MetaMask Delegation Toolkit package. You'll need to request access from the MetaMask Delegation team to get this token.

### 3. Install dependencies

```bash
npm run install
```

> **Note**: This project uses a custom install script (`scripts/install.sh`) that creates the necessary `.npmrc` file with authentication for the private MetaMask packages. This is required to access the `@metamask-private/delegator-core-viem` package.

### 4. Run the development server

```bash
npm run dev
```

This will start the development server at http://localhost:3000.

## 🏗️ Project Architecture

Cyphera Web is built using Next.js 14's App Router and follows a modern, modular architecture:

### Key Components

- **Authentication Flow**: Email verification and onboarding process
- **Dashboard**: Central hub for merchants to manage subscriptions
- **Products Management**: Creation and management of subscription products
- **Customers Management**: Tracking and managing customer relationships
- **Wallets Integration**: Management of crypto wallets and blockchain operations
- **Transactions**: Monitoring payment transactions
- **Subscriptions**: Creating and managing subscription models

### Technology Stack

- **Frontend Framework**: Next.js 14 with App Router
- **Authentication**: Supabase Auth
- **UI Components**: Shadcn UI, Radix UI
- **Styling**: Tailwind CSS
- **State Management**: React Query (TanStack Query)
- **Web3 Integration**: Viem v2, Wagmi v2
- **Smart Account Delegation**: MetaMask Delegation Toolkit
- **Form Management**: React Hook Form with Zod validation

## 🔄 Application Lifecycle

1. **Authentication**:

   - Users authenticate through Supabase
   - Email verification is required
   - Onboarding flow to collect additional information

2. **Dashboard Access**:

   - After authentication, users are redirected to the dashboard
   - Middleware ensures proper authentication state

3. **Product Creation**:

   - Merchants create subscription products
   - Configure pricing, intervals, and blockchain tokens

4. **Subscription Processing**:

   - Customers can subscribe to products
   - Delegation framework manages access rights
   - Smart contracts handle payment processing

5. **Subscription Management**:
   - Tracking active subscriptions
   - Managing renewal and cancellation

## 🧩 Core Services

### CypheraAPIClient

The `CypheraAPIClient` is the central service for API interactions, consisting of:

- **Users API**: User management
- **Accounts API**: Account management
- **Customers API**: Customer relationship management
- **Products API**: Subscription product management
- **Networks API**: Blockchain network configuration
- **Wallets API**: Crypto wallet management
- **Subscribe API**: Subscription processing with MetaMask delegation

### Middleware

The application middleware handles:

- Authentication state management
- Route protection
- User onboarding flow
- Rate limiting
- Session management

### MetaMask Delegation Integration

The platform utilizes MetaMask's Delegation Toolkit to enable delegated smart account operations, allowing:

- Secure subscription authorization
- Delegated payment processing
- Token-gated access to content

## 🛡️ Security Considerations

- Proper rate limiting for authentication endpoints
- Email verification requirement
- Secure token handling with environment variables
- Protected routes with authentication checks

## 🤝 Contributing

Contributions to Cyphera Web are welcome! Please follow the standard fork and pull request workflow.

## 📄 License

[License information]

---

For more information or assistance, please contact the development team.

# Circle Wallet Integration

## Overview

The Cyphera web application integrates Circle's Programmable Wallet (UCW) technology to provide a comprehensive self-custody wallet solution. The integration includes user initialization, wallet creation, transaction handling, and balance management for Circle wallets.

The implementation is organized into several React components that leverage the Circle Web SDK for client-side interactions and our backend API for server-side operations. This architecture ensures proper error handling, loading states, and a responsive user interface.

### Components

#### 1. InitializeCircleUser

This component checks if a user is initialized with Circle and guides them through the initialization process if needed. It handles the creation of a user profile and setting up a PIN for transaction security.

**Features:**

- User initialization status check
- PIN setup flow with the Circle SDK
- Comprehensive error handling and retry mechanisms
- Loading states and user feedback

**Example Usage:**

```tsx
// In a wallet setup page
import { InitializeCircleUser } from '@/components/wallets/initialize-circle-user';

function WalletSetupPage() {
  return (
    <div>
      <h1>Set Up Your Wallet</h1>
      <InitializeCircleUser />
    </div>
  );
}
```

#### 2. CircleWalletTransaction

This component provides a form for creating and sending transactions from a Circle wallet. It includes:

**Features:**

- USDC transfer form with validation
- Fee level selection (LOW, MEDIUM, HIGH)
- Fee estimation before transaction submission
- Transaction signing with PIN verification via Circle SDK
- Comprehensive error handling and loading states

**Example Usage:**

```tsx
import { CircleWalletTransaction } from '@/components/wallets/circle-wallet-transaction';

function TransactionPage({ wallet }) {
  return (
    <div>
      <h1>Send USDC</h1>
      <CircleWalletTransaction
        wallet={wallet}
        onSuccess={() => console.log('Transaction created!')}
      />
    </div>
  );
}
```

#### 3. CircleWalletHistory

This component displays a table of transactions for a Circle wallet with filtering options.

**Features:**

- Transaction history with pagination
- Filtering by transaction status and type (incoming/outgoing)
- Formatted transaction details including amounts, addresses, and status
- Blockchain explorer links for transaction verification
- Loading states and error handling

**Example Usage:**

```tsx
import { CircleWalletHistory } from '@/components/wallets/circle-wallet-history';

function TransactionHistoryPage({ wallet }) {
  return (
    <div>
      <h1>Transaction History</h1>
      <CircleWalletHistory
        wallet={wallet}
        onRefresh={() => console.log('Refreshing transactions')}
      />
    </div>
  );
}
```

#### 4. WalletDetailsTabs

This component provides a tabbed interface for viewing and managing a wallet's details, including balances, transactions, and settings.

**Features:**

- Overview tab with wallet information and balances
- Transactions tab with transaction form and history
- Settings tab with wallet management options
- PIN update and recovery options
- Wallet explorer links

**Example Usage:**

```tsx
import { WalletDetailsTabs } from '@/components/wallets/wallet-details-tabs';

function WalletDetailsPage({ wallet }) {
  return (
    <div>
      <h1>Wallet Details</h1>
      <WalletDetailsTabs wallet={wallet} />
    </div>
  );
}
```

#### 5. SetupPinDialog

This component handles the PIN setup process for Circle wallets, including PIN creation and security questions.

**Features:**

- PIN setup dialog with Circle SDK integration
- Challenge execution for PIN creation
- Error handling and loading states
- Completion callback

**Example Usage:**

```tsx
import { SetupPinDialog } from '@/components/wallets/setup-pin-dialog';

function PinSetupPage() {
  const [isPinDialogOpen, setIsPinDialogOpen] = useState(false);

  return (
    <div>
      <Button onClick={() => setIsPinDialogOpen(true)}>Set Up PIN</Button>
      <SetupPinDialog
        open={isPinDialogOpen}
        onOpenChange={setIsPinDialogOpen}
        onComplete={() => console.log('PIN setup complete')}
      />
    </div>
  );
}
```

#### 6. CreateCircleWalletDialog

This component provides a dialog for creating new Circle wallets, including selecting the blockchain network.

**Features:**

- Wallet name input
- Blockchain selection (supports multiple networks)
- Challenge execution with the Circle SDK
- Error handling and loading states

**Example Usage:**

```tsx
import { CreateCircleWalletDialog } from '@/components/wallets/create-circle-wallet-dialog';

function WalletCreationPage() {
  return (
    <div>
      <h1>Create a Wallet</h1>
      <CreateCircleWalletDialog onWalletCreated={() => console.log('Wallet created!')} />
    </div>
  );
}
```

#### 7. CircleWalletBalances

This component displays the token balances for a Circle wallet with refresh functionality and balance change tracking.

**Features:**

- Display of USDC and native token balances
- Balance change indicators (up/down with percentages)
- Proper decimal formatting based on token type
- Auto-refresh and manual refresh options
- Error handling and loading states

**Example Usage:**

```tsx
import { CircleWalletBalances } from '@/components/wallets/circle-wallet-balances';

function BalancesPage({ wallet }) {
  return (
    <div>
      <h1>Wallet Balances</h1>
      <CircleWalletBalances wallet={wallet} />
    </div>
  );
}
```

### Utility Functions

The `circle-constants.ts` file provides utility functions for working with Circle wallets:

- `getBlockchainInfo`: Get information about a blockchain by ID
- `getExplorerUrl`: Get the explorer URL for a transaction
- `getAddressExplorerUrl`: Get the explorer URL for an address
- `formatAddress`: Format a wallet address for display
- `getBlockchainFromWalletId`: Extract the blockchain ID from a Circle wallet ID

### Integration with Circle SDK

The Circle integration uses the Circle Web SDK for client-side operations such as:

- User authentication
- PIN challenge execution
- Wallet creation challenge execution
- Transaction signing

The SDK is initialized and managed by the `CircleSDKProvider` component in `providers/circle-sdk-provider.tsx`. This provider makes the SDK instance available to all components through the `useCircleSDK` hook.

### Known Issues and Edge Cases

1. **Challenge Timeouts**: Circle challenges may time out after a period of inactivity. If a user takes too long to complete a challenge, it may expire and need to be recreated.

2. **Network-Specific Behavior**: Different blockchains may have slightly different behavior for transactions and fee estimation. The components handle these differences but may require updates as Circle adds new networks.

3. **PIN Recovery**: PIN recovery requires the user to answer their security questions correctly. If a user forgets both their PIN and security answers, they cannot recover their wallet.

4. **Balance Formatting**: Token balances require proper decimal formatting based on the token's decimal count. The components handle common tokens, but new tokens may require updates.

### Testing with Circle's Testnet

1. **Setup Testnet Environment**:

   - Ensure your Circle API credentials are configured for testnet
   - Use testnet blockchain networks (e.g., Polygon Mumbai, Ethereum Sepolia)

2. **Test Wallets**:

   - Create test wallets on multiple testnets to verify cross-chain functionality
   - Test wallet creation, PIN setup, and recovery

3. **Test Transactions**:

   - Use faucets to obtain testnet tokens
   - Test sending transactions with different fee levels
   - Verify transaction status updates correctly

4. **Error Testing**:
   - Test network errors by temporarily disabling internet access
   - Test SDK errors by providing invalid inputs
   - Verify error messages are user-friendly and helpful

### Troubleshooting

1. **PIN Challenge Fails**:

   - Check if the challenge has expired
   - Verify the user token is valid
   - Check console for detailed error messages

2. **Balances Not Showing**:

   - Verify the wallet ID is correct
   - Check that the blockchain network is supported
   - Wait for confirmation if tokens were recently sent

3. **Transaction Creation Fails**:

   - Verify the wallet has sufficient balance
   - Check that the destination address is valid
   - Ensure the user's PIN is set up correctly

4. **User Initialization Fails**:
   - Check if the user already has an account
   - Verify API credentials are correct
   - Ensure the browser supports the Circle SDK requirements
