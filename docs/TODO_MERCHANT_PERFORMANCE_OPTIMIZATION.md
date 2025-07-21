# TODO: Merchant Site Performance Optimization

## 🔍 Performance Analysis: Root Causes

### **1. Authentication Waterfall Problem**

**Every single page navigation triggers a cascade of slow operations:**

```typescript
// On EVERY page change, this happens:
useEffect(() => {
  async function checkAuth() {
    const response = await fetch('/api/auth/me', {
      credentials: 'include',
    });
    // ... processing
  }
  checkAuth();
}, [pathname, router, isPublicRoute]); // Runs on every route change
```

**The Problem:** Each page navigation waits for authentication validation before rendering, creating a blocking waterfall effect.

### **2. Multiple Sequential API Calls Per Page**

**Each merchant page makes multiple API calls in sequence:**

- **Dashboard**: `/api/auth/me` → `/api/customers` → `/api/subscriptions` → `/api/transactions`
- **Products**: `/api/auth/me` → `/api/products` → `/api/networks` → `/api/tokens`
- **Customers**: `/api/auth/me` → `/api/customers` → (individual customer details)
- **Transactions**: `/api/auth/me` → `/api/transactions` → (transaction details)

**The Problem:** Sequential loading instead of parallel fetching multiplies load times.

### **3. No Caching Strategy**

**Every navigation refetches identical data:**

```typescript
// This runs fresh on every page visit
useEffect(() => {
  const fetchData = async () => {
    const response = await fetch('/api/customers');
    // No caching, no persistence
  };
  fetchData();
}, []);
```

**The Problem:** User data, products, and other relatively static data is refetched constantly.

### **4. Blocking Server-Side Operations**

**API routes perform heavy operations synchronously:**

- Database queries without connection pooling
- External API calls (Circle, blockchain) block response
- No background processing for heavy operations
- Synchronous session validation on every request

### **5. Client-Side State Management Issues**

**No global state management:**

- Each page component manages its own state
- No shared state between pages
- Authentication state recreated on every navigation
- User context lost between pages

## 🚀 **Optimization Roadmap**

### **Priority 1: Critical Performance Fixes**

#### **A. Implement Authentication Context**

```typescript
// Create global auth context that persists across pages
const AuthContext = createContext();

// Cache auth state, only refresh when needed
const useAuth = () => {
  // Implement with React Query or SWR for caching
};
```

#### **B. Parallel Data Fetching**

```typescript
// Instead of sequential:
const [user, customers, products] = await Promise.all([
  fetch('/api/auth/me'),
  fetch('/api/customers'),
  fetch('/api/products'),
]);
```

#### **C. Implement React Query/SWR**

```typescript
// Add caching layer for all API calls
const { data: customers, isLoading } = useQuery({
  queryKey: ['customers'],
  queryFn: fetchCustomers,
  staleTime: 5 * 60 * 1000, // 5 minutes
});
```

### **Priority 2: Backend Optimizations**

#### **A. Database Connection Pooling**

- Implement proper connection pooling
- Add database query optimization
- Create indexes for frequently queried fields

#### **B. API Route Optimization**

```typescript
// Add response caching
export async function GET(request: NextRequest) {
  const cached = await redis.get(cacheKey);
  if (cached) return Response.json(cached);

  // ... fetch data
  await redis.setex(cacheKey, 300, data); // 5min cache
  return Response.json(data);
}
```

#### **C. Background Job Processing**

- Move heavy operations to background jobs
- Implement webhook handlers for real-time updates
- Use Redis for session storage instead of database

### **Priority 3: Advanced Optimizations**

#### **A. Route-Level Code Splitting**

```typescript
// Lazy load heavy components
const ProductsPage = lazy(() => import('./products/page'));
const CustomersPage = lazy(() => import('./customers/page'));
```

#### **B. Prefetching Strategy**

```typescript
// Prefetch likely next pages
const router = useRouter();
router.prefetch('/merchants/customers');
```

#### **C. Optimistic Updates**

```typescript
// Update UI immediately, sync with server later
const updateCustomer = useMutation({
  mutationFn: updateCustomerAPI,
  onMutate: async (newData) => {
    // Optimistically update UI
    queryClient.setQueryData(['customer', id], newData);
  },
});
```

## 🎯 **Implementation Strategy**

### **Phase 1: Quick Wins (1-2 days)**

1. Add React Query/SWR for caching
2. Implement parallel API calls where possible
3. Add loading states and skeleton screens
4. Cache authentication state globally

### **Phase 2: Architecture Changes (3-5 days)**

1. Refactor authentication to use context
2. Implement proper error boundaries
3. Add database connection pooling
4. Optimize API route responses

### **Phase 3: Advanced Features (1-2 weeks)**

1. Add background job processing
2. Implement real-time updates via websockets
3. Add advanced caching strategies
4. Performance monitoring and analytics

## 📊 **Expected Performance Improvements**

### **Before Optimization:**

- **Page Navigation**: 3-8 seconds
- **Data Loading**: 2-5 seconds per API call
- **User Experience**: Blocking, unresponsive

### **After Optimization:**

- **Page Navigation**: 200-500ms
- **Data Loading**: Instant (cached) or 300-800ms
- **User Experience**: Smooth, responsive, optimistic updates

## 🔧 **Technical Implementation Notes**

### **Authentication Context Structure**

```typescript
interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}
```

### **React Query Configuration**

```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 3,
      refetchOnWindowFocus: false,
    },
  },
});
```

### **API Response Caching Strategy**

```typescript
// Cache static/semi-static data longer
const CACHE_DURATIONS = {
  user: 5 * 60, // 5 minutes
  products: 30 * 60, // 30 minutes
  networks: 60 * 60, // 1 hour
  customers: 2 * 60, // 2 minutes
  transactions: 1 * 60, // 1 minute
};
```

## 📝 **Action Items Checklist**

- [ ] Install and configure React Query/SWR
- [ ] Create global AuthContext provider
- [ ] Refactor all API calls to use parallel fetching
- [ ] Add proper loading states and error handling
- [ ] Implement database connection pooling
- [ ] Add API response caching
- [ ] Optimize database queries with indexes
- [ ] Add performance monitoring
- [ ] Implement optimistic updates for user actions
- [ ] Add prefetching for common navigation paths

## 🚨 **Critical Issues to Address First**

1. **Authentication blocking every page load** - This is the #1 performance killer
2. **Sequential API calls** - Should be parallel where possible
3. **No caching strategy** - Identical data fetched repeatedly
4. **Heavy synchronous operations** - Move to background or optimize

---

_This document should be updated as optimizations are implemented and new performance issues are identified._
