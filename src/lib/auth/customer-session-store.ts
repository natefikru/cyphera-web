// Edge Runtime compatible customer session store
// Uses only in-memory storage to avoid Node.js API limitations

interface CustomerSessionData {
  access_token: string;
  customer_id?: string;
  customer_email?: string;
  customer_name?: string;
  wallet_address?: string;
  wallet_id?: string;
  finished_onboarding?: boolean; // Add onboarding status to session
  created_at: number;
  expires_at: number;
}

interface CustomerSessionStats {
  total_sessions: number;
  active_sessions: number;
  expired_sessions: number;
  memory_usage_kb: number;
}

class CustomerSessionStore {
  private sessions = new Map<string, CustomerSessionData>();
  private cleanupInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    // Start cleanup interval (hourly)
    this.startCleanup();
  }

  /**
   * Create a new customer session with the provided data
   */
  createSession(data: {
    access_token: string;
    customer_id?: string;
    customer_email?: string;
    customer_name?: string;
    wallet_address?: string;
    wallet_id?: string;
    finished_onboarding?: boolean; // Add onboarding status parameter
  }): string {
    const sessionId = this.generateSessionId();
    const now = Date.now();
    const expiresAt = now + (7 * 24 * 60 * 60 * 1000); // 7 days
    
    const sessionData: CustomerSessionData = {
      ...data,
      created_at: now,
      expires_at: expiresAt,
    };
    
    this.sessions.set(sessionId, sessionData);
    
    return sessionId;
  }

  /**
   * Get customer session data by session ID
   */
  getSession(sessionId: string): CustomerSessionData | null {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      return null;
    }
    
    // Check if session is expired
    if (Date.now() > session.expires_at) {
      this.sessions.delete(sessionId);
      return null;
    }
    
    return session;
  }

  /**
   * Update an existing customer session
   */
  updateSession(sessionId: string, updates: Partial<CustomerSessionData>): boolean {
    const session = this.sessions.get(sessionId);
    
    if (!session) {
      return false;
    }
    
    // Check if session is expired
    if (Date.now() > session.expires_at) {
      this.sessions.delete(sessionId);
      return false;
    }
    
    // Update session data
    const updatedSession = { ...session, ...updates };
    this.sessions.set(sessionId, updatedSession);
    
    return true;
  }

  /**
   * Delete a customer session
   */
  deleteSession(sessionId: string): boolean {
    const existed = this.sessions.has(sessionId);
    this.sessions.delete(sessionId);
    
    return existed;
  }

  /**
   * Get customer session statistics
   */
  getStats(): CustomerSessionStats {
    const now = Date.now();
    let activeCount = 0;
    let expiredCount = 0;
    
    for (const session of this.sessions.values()) {
      if (now > session.expires_at) {
        expiredCount++;
      } else {
        activeCount++;
      }
    }
    
    // Rough memory calculation (each session ~1KB)
    const memoryUsageKB = this.sessions.size * 1;
    
    return {
      total_sessions: this.sessions.size,
      active_sessions: activeCount,
      expired_sessions: expiredCount,
      memory_usage_kb: memoryUsageKB,
    };
  }

  /**
   * Generate a cryptographically secure session ID
   */
  private generateSessionId(): string {
    // Use crypto.getRandomValues for secure random generation
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Start automatic cleanup of expired sessions
   */
  private startCleanup(): void {
    // Run cleanup every hour
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredSessions();
    }, 60 * 60 * 1000);
  }

  /**
   * Clean up expired customer sessions
   */
  private cleanupExpiredSessions(): void {
    const now = Date.now();
    const expiredSessions: string[] = [];
    
    for (const [sessionId, session] of this.sessions.entries()) {
      if (now > session.expires_at) {
        expiredSessions.push(sessionId);
      }
    }
    
    // Remove expired sessions
    for (const sessionId of expiredSessions) {
      this.sessions.delete(sessionId);
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.sessions.clear();
  }
}

// Create global instance with proper fallback
function createGlobalCustomerSessionStore(): CustomerSessionStore {
  if (typeof globalThis !== 'undefined' && globalThis.__customerSessionStore) {
    return globalThis.__customerSessionStore;
  }
  
  const store = new CustomerSessionStore();
  
  if (typeof globalThis !== 'undefined') {
    globalThis.__customerSessionStore = store;
  }
  
  return store;
}

// Export singleton instance
export const customerSessionStore = createGlobalCustomerSessionStore();

// Declare global type for TypeScript
declare global {
  // eslint-disable-next-line no-var
  var __customerSessionStore: CustomerSessionStore | undefined;
} 