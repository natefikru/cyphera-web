// Edge Runtime compatible session store
// Uses only in-memory storage to avoid Node.js API limitations

interface SessionData {
  access_token: string;
  account_id?: string;
  user_id?: string;
  workspace_id?: string;
  email?: string;
  created_at: number;
  expires_at: number;
}

interface SessionStats {
  total_sessions: number;
  active_sessions: number;
  expired_sessions: number;
  memory_usage_kb: number;
}

class SessionStore {
  private sessions = new Map<string, SessionData>();
  private cleanupInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    // Start cleanup interval (hourly)
    this.startCleanup();
  }

  /**
   * Create a new session with the provided data
   */
  createSession(data: {
    access_token: string;
    account_id?: string;
    user_id?: string;
    workspace_id?: string;
    email?: string;
  }): string {
    const sessionId = this.generateSessionId();
    const now = Date.now();
    const expiresAt = now + (7 * 24 * 60 * 60 * 1000); // 7 days
    
    const sessionData: SessionData = {
      ...data,
      created_at: now,
      expires_at: expiresAt,
    };
    
    this.sessions.set(sessionId, sessionData);
    
    return sessionId;
  }

  /**
   * Get session data by session ID
   */
  getSession(sessionId: string): SessionData | null {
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
   * Update an existing session
   */
  updateSession(sessionId: string, updates: Partial<SessionData>): boolean {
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
   * Delete a session
   */
  deleteSession(sessionId: string): boolean {
    const existed = this.sessions.has(sessionId);
    this.sessions.delete(sessionId);
    
    return existed;
  }

  /**
   * Get session statistics
   */
  getStats(): SessionStats {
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
   * Clean up expired sessions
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
function createGlobalSessionStore(): SessionStore {
  console.log('🔍 [SessionStore] Creating/retrieving global session store');
  
  if (typeof globalThis !== 'undefined' && globalThis.__sessionStore) {
    console.log('✅ [SessionStore] Using existing global session store, stats:', globalThis.__sessionStore.getStats());
    return globalThis.__sessionStore;
  }
  
  console.log('🆕 [SessionStore] Creating new session store instance');
  const store = new SessionStore();
  
  if (typeof globalThis !== 'undefined') {
    globalThis.__sessionStore = store;
    console.log('✅ [SessionStore] Stored new instance in globalThis');
  } else {
    console.warn('⚠️ [SessionStore] globalThis not available, session store won\'t persist');
  }
  
  return store;
}

// Export singleton instance
export const sessionStore = createGlobalSessionStore();

// TypeScript global declaration
declare global {
  // eslint-disable-next-line no-var
  var __sessionStore: SessionStore | undefined;
} 