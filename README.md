# Cyphera Web - Crypto-Based Subscription Platform

Cyphera Web is a modern, Next.js-based frontend application that enables businesses to create, manage, and sell crypto-based subscription products. The platform leverages blockchain technology and Web3 capabilities to provide a seamless experience for managing digital subscriptions through crypto payments.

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
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Cyphera API Configuration
CYPHERA_API_BASE_URL=http://localhost:8000
CYPHERA_API_KEY=your_api_key_here
CYPHERA_DELEGATE_ADDRESS=0x0000000000000000000000000000000000000000

# Circle API Configuration
CIRCLE_API_KEY=your_circle_api_key_here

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
