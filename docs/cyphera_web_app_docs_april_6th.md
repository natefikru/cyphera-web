# Cyphera Web Application Documentation

## Overview

Cyphera Web is a comprehensive cryptocurrency-based subscription platform that enables businesses to create, manage, and monetize subscription products using blockchain technology. The platform integrates with Circle's Programmable Wallet technology to provide self-custody wallet solutions, transaction handling, and subscription management capabilities.

## Architecture Diagram

```mermaid
graph TD
    A[User/Client Browser] --> B[Next.js Frontend]
    B --> C[Authentication Service]
    B --> D[Wallet Management]
    B --> E[Subscription Management]
    B --> F[Product Management]
    B --> G[Customer Management]
    B --> H[Transaction Management]

    C --> I[Supabase Auth]
    D --> J[Circle API Integration]
    E --> K[Cyphera Backend API]
    F --> K
    G --> K
    H --> J

    J --> L[Circle Programmable Wallets]
    K --> M[Blockchain Networks]

    subgraph "Frontend Components"
        B
        N[UI Components] --> B
        O[Web3 Components] --> B
        P[Form Components] --> B
    end

    subgraph "Backend Services"
        K
        Q[API Endpoints] --> K
        R[Data Processing] --> K
        S[Business Logic] --> K
    end

    subgraph "External Services"
        I
        L
        M
    end
```

## Application Flow

### 1. Authentication Flow

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant SupabaseAuth
    participant CypheraAPI

    User->>Frontend: Access Application
    Frontend->>SupabaseAuth: Check Authentication
    alt Not Authenticated
        SupabaseAuth-->>Frontend: Not Authenticated
        Frontend->>Frontend: Redirect to Login Page
        User->>Frontend: Enter Credentials
        Frontend->>SupabaseAuth: Authenticate User
        SupabaseAuth-->>Frontend: Auth Success + Token
        Frontend->>CypheraAPI: Initialize User
    else Already Authenticated
        SupabaseAuth-->>Frontend: User Authenticated
        Frontend->>CypheraAPI: Get User Data
    end
    CypheraAPI-->>Frontend: User Data
    Frontend->>Frontend: Redirect to Dashboard
    Frontend-->>User: Display Dashboard
```

### 2. Wallet Management Flow

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant CypheraAPI
    participant CircleAPI

    User->>Frontend: Access Wallet Management
    Frontend->>CypheraAPI: Get User Wallets
    CypheraAPI->>CircleAPI: Fetch Wallets
    CircleAPI-->>CypheraAPI: Wallet Data
    CypheraAPI-->>Frontend: Wallet List
    Frontend-->>User: Display Wallets

    alt Create New Wallet
        User->>Frontend: Create Wallet Action
        Frontend->>Frontend: Display Create Dialog
        User->>Frontend: Confirm Creation
        Frontend->>CypheraAPI: Create Wallet Request
        CypheraAPI->>CircleAPI: Create Wallet
        CircleAPI-->>CypheraAPI: Wallet Created
        CypheraAPI-->>Frontend: New Wallet Data
        Frontend-->>User: Display New Wallet
    end

    alt View Wallet Transactions
        User->>Frontend: Select Wallet
        Frontend->>CypheraAPI: Get Wallet Transactions
        CypheraAPI->>CircleAPI: Fetch Transactions
        CircleAPI-->>CypheraAPI: Transaction Data
        CypheraAPI-->>Frontend: Transaction List
        Frontend-->>User: Display Transactions
    end
```

### 3. Subscription Management Flow

```mermaid
sequenceDiagram
    actor Merchant
    actor Customer
    participant Frontend
    participant CypheraAPI
    participant BlockchainNetworks

    Merchant->>Frontend: Create Subscription Product
    Frontend->>CypheraAPI: Save Product
    CypheraAPI-->>Frontend: Product Created
    Frontend-->>Merchant: Product Creation Confirmation

    Customer->>Frontend: View Subscription Products
    Frontend->>CypheraAPI: Get Products
    CypheraAPI-->>Frontend: Product List
    Frontend-->>Customer: Display Products

    Customer->>Frontend: Subscribe to Product
    Frontend->>CypheraAPI: Process Subscription
    CypheraAPI->>BlockchainNetworks: Process Payment
    BlockchainNetworks-->>CypheraAPI: Payment Confirmed
    CypheraAPI-->>Frontend: Subscription Active
    Frontend-->>Customer: Subscription Confirmation

    Merchant->>Frontend: View Subscriptions
    Frontend->>CypheraAPI: Get Subscriptions
    CypheraAPI-->>Frontend: Subscription Data
    Frontend-->>Merchant: Display Subscriptions
```

## Key Components Explanation

### Authentication System

Cyphera uses Supabase for authentication, providing a secure and reliable way for users to log in and manage their accounts. The process includes:

1. **User Registration**: New users can create accounts using email/password
2. **Email Verification**: Ensures user emails are valid
3. **Session Management**: Secure token-based session handling
4. **Middleware Protection**: Routes are protected based on authentication state

### Wallet Management

The wallet management functionality is built around Circle's Programmable Wallet technology:

1. **User Initialization**: First-time users are initialized with Circle's system
2. **PIN Setup**: Users establish a secure PIN for transaction authorization
3. **Wallet Creation**: Users can create multiple blockchain wallets
4. **Balance Management**: View token balances across wallets
5. **Transaction History**: Track and review past transactions

### Product Management

Merchants can create and manage subscription products with features including:

1. **Product Creation**: Set up new subscription offerings
2. **Pricing Configuration**: Set prices in crypto tokens
3. **Subscription Terms**: Configure billing intervals and conditions
4. **Product Catalog**: Showcase offerings to potential customers

### Subscription Management

The platform handles the entire subscription lifecycle:

1. **Subscription Processing**: Handle customer subscriptions to products
2. **Payment Collection**: Automate recurring payments through smart contracts
3. **Subscription Tracking**: Monitor active subscriptions
4. **Renewal Management**: Handle subscription renewals and cancellations

### Transaction Management

Comprehensive transaction capabilities allow for:

1. **Transaction Creation**: Send tokens between wallets
2. **Fee Estimation**: Calculate network fees before submission
3. **Transaction Signing**: Secure PIN verification for authorizing transactions
4. **Transaction Monitoring**: Track status of pending and completed transactions

### Customer Management

Merchants can manage their customer relationships with:

1. **Customer Profiles**: View customer information
2. **Subscription Tracking**: See which products customers are subscribed to
3. **Communication Tools**: Engage with customers

## Technical Stack Details

### Frontend

- **Framework**: Next.js 14 with App Router
- **State Management**: React Query (TanStack Query)
- **UI Components**: Shadcn UI, Radix UI
- **Styling**: Tailwind CSS
- **Web3 Integration**: Viem v2, Wagmi v2
- **Form Handling**: React Hook Form with Zod validation

### Backend Integration

- **Authentication**: Supabase Auth
- **API Client**: Custom CypheraAPI client for backend communication
- **Circle Integration**: Dedicated CircleAPI client for Circle services
- **Smart Account Delegation**: MetaMask Delegation Toolkit

### External Integrations

- **Circle Programmable Wallets**: For wallet and transaction management
- **Blockchain Networks**: For on-chain operations
- **Supabase**: For authentication and data storage

## User Journeys

### Merchant Journey

1. **Onboarding**: Sign up, verify email, complete profile
2. **Product Setup**: Create subscription products with pricing and terms
3. **Dashboard**: Monitor active subscriptions and revenue
4. **Customer Management**: Track and manage customer relationships
5. **Wallet Management**: Handle crypto assets and transactions

### Customer Journey

1. **Discovery**: Browse available subscription products
2. **Subscription**: Select a product and complete the subscription process
3. **Wallet Setup**: Create or connect a wallet for payments
4. **Transaction**: Authorize payment for subscription
5. **Access**: Gain access to subscribed content or services

## Conclusion

The Cyphera Web application provides a comprehensive platform for crypto-based subscription management, combining the power of blockchain technology with user-friendly interfaces. The system's modular architecture allows for flexibility and scalability while maintaining a secure and reliable user experience for both merchants and customers.
