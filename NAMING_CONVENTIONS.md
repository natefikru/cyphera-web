# Naming Conventions and Directory Structure Standards

## File Naming Conventions

### 1. **General Rules**

- Use **kebab-case** for all file and directory names
- Use descriptive names that clearly indicate the file's purpose
- Keep names concise but meaningful

### 2. **Specific File Types**

#### **Components** (.tsx)

- Regular components: `component-name.tsx`
- Page components: `page.tsx` (Next.js convention)
- Layout components: `layout.tsx` (Next.js convention)
- Examples: `product-card.tsx`, `wallet-list.tsx`, `user-profile.tsx`

#### **Hooks** (.ts)

- Always prefix with `use-` followed by kebab-case
- Examples: `use-auth.ts`, `use-wallet-balance.ts`, `use-form-submit.ts`
- ❌ Wrong: `useAuth.ts`, `useWalletBalance.ts`
- ✅ Correct: `use-auth.ts`, `use-wallet-balance.ts`

#### **Utilities** (.ts)

- Use descriptive kebab-case names
- Group related utilities in subdirectories
- Examples: `format-currency.ts`, `validate-address.ts`, `parse-error.ts`

#### **Types** (.ts)

- Use kebab-case matching the domain
- Examples: `wallet.ts`, `subscription-event.ts`, `product-token.ts`
- ❌ Wrong: `subscription_event.ts`
- ✅ Correct: `subscription-event.ts`

#### **API Routes** (.ts)

- Follow Next.js conventions
- Use `route.ts` for API routes
- Dynamic segments use brackets: `[id]/route.ts`

#### **Constants** (.ts)

- Use kebab-case for constant files
- Examples: `blockchain.ts`, `currency.ts`, `api-endpoints.ts`

#### **Services/API Clients** (.ts)

- Use descriptive kebab-case with clear purpose
- Examples: `api-client.ts`, `websocket-service.ts`, `cache-manager.ts`

### 3. **Directory Names**

- Always use kebab-case for directories
- Use plural for collections: `components`, `hooks`, `utils`
- Use singular for groupings: `auth`, `wallet`, `product`

## Directory Structure

### Current Issues to Fix:

1. Inconsistent hook naming (mix of camelCase and kebab-case)
2. Underscore in type files (`subscription_event.ts`)
3. Lib directory lacks clear organization
4. Mixed naming patterns in services

### Proposed Lib Directory Structure:

```
src/lib/
├── api/                    # API clients and configurations
│   ├── clients/           # API client instances
│   ├── server/            # Server-side API utilities
│   └── public/            # Public API utilities
├── auth/                   # Authentication utilities
│   ├── guards/            # Auth guards and checks
│   ├── session/           # Session management
│   └── stores/            # Auth stores
├── cache/                  # Caching utilities
├── constants/              # Application constants
├── core/                   # Core utilities
│   ├── errors/            # Error handling
│   ├── logger/            # Logging utilities
│   └── validation/        # Validation schemas
├── features/               # Feature-specific utilities
│   ├── products/          # Product utilities
│   ├── wallets/           # Wallet utilities
│   └── subscriptions/     # Subscription utilities
├── query/                  # React Query utilities
├── web3/                   # Web3 and blockchain utilities
│   ├── config/            # Web3 configurations
│   ├── contracts/         # Contract interfaces
│   └── utils/             # Web3 utilities
└── utils/                  # General utilities
    ├── format/            # Formatting utilities
    ├── parse/             # Parsing utilities
    └── validate/          # Validation utilities
```

## Migration Tasks

### Phase 1: File Renaming (⭐ 1/5 difficulty)

1. Rename hook files from camelCase to kebab-case
2. Fix type file with underscore (`subscription_event.ts` → `subscription-event.ts`)
3. Ensure all new files follow conventions

### Phase 2: Lib Restructuring (⭐⭐ 2/5 difficulty)

1. Create new directory structure
2. Move files to appropriate locations
3. Update all imports
4. Add barrel exports for each directory
