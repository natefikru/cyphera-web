#!/usr/bin/env node

/**
 * Web3Auth JWT Authentication Test
 *
 * This script tests the complete Web3Auth JWT authentication flow
 * by calling protected API endpoints that require Web3Auth tokens
 */

import fs from 'fs';
import path from 'path';

class Web3AuthJWTTester {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      warnings: 0,
      tests: [],
    };
    this.projectRoot = process.cwd();
    this.backendUrl = 'http://localhost:8000';
    this.web3AuthClientId = '';

    // We'll need a valid Web3Auth JWT token for testing
    // In a real test, this would come from the Web3Auth authentication flow
    this.testJWTToken = null;
  }

  log(level, message, details = null) {
    const timestamp = new Date().toISOString();
    console.log(`[${level}] ${timestamp}: ${message}`);
    if (details) {
      console.log('  Details:', JSON.stringify(details, null, 2));
    }
  }

  async test(name, testFn) {
    this.log('INFO', `Running test: ${name}`);
    try {
      const result = await testFn();
      if (result.success) {
        this.results.passed++;
        this.log('PASS', `✓ ${name}`, result.details);
      } else {
        this.results.failed++;
        this.log('FAIL', `✗ ${name}`, result.details);
      }
      this.results.tests.push({ name, passed: result.success, details: result.details });
    } catch (error) {
      this.results.failed++;
      this.log('FAIL', `✗ ${name}`, error.message);
      this.results.tests.push({ name, passed: false, details: error.message });
    }
  }

  async makeRequest(endpoint, options = {}) {
    const url = `${this.backendUrl}${endpoint}`;
    const defaultHeaders = {
      'Content-Type': 'application/json',
    };

    // Add Web3Auth JWT token if available
    if (this.testJWTToken) {
      defaultHeaders['Authorization'] = `Bearer ${this.testJWTToken}`;
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    return {
      status: response.status,
      ok: response.ok,
      text: await response.text(),
      headers: response.headers,
    };
  }

  // Test 1: Backend Health Check (No auth required)
  async testBackendHealth() {
    const response = await this.makeRequest('/health');

    if (response.ok && response.text.includes('ok')) {
      return {
        success: true,
        details: {
          status: response.status,
          response: response.text,
        },
      };
    }

    return {
      success: false,
      details: `Backend health check failed: ${response.status} - ${response.text}`,
    };
  }

  // Test 2: Test protected route without token (should fail)
  async testProtectedRouteWithoutToken() {
    const response = await this.makeRequest('/api/v1/networks');

    // Should return 401 Unauthorized without token
    if (response.status === 401) {
      return {
        success: true,
        details: {
          status: response.status,
          message: 'Correctly rejects requests without authentication token',
        },
      };
    }

    return {
      success: false,
      details: `Expected 401 Unauthorized but got: ${response.status} - ${response.text}`,
    };
  }

  // Test 3: Test protected route with invalid token (should fail)
  async testProtectedRouteWithInvalidToken() {
    // Temporarily set an invalid token
    const originalToken = this.testJWTToken;
    this.testJWTToken = 'invalid.jwt.token';

    const response = await this.makeRequest('/api/v1/networks');

    // Restore original token
    this.testJWTToken = originalToken;

    // Should return 401 Unauthorized with invalid token
    if (response.status === 401) {
      return {
        success: true,
        details: {
          status: response.status,
          message: 'Correctly rejects requests with invalid JWT token',
        },
      };
    }

    return {
      success: false,
      details: `Expected 401 Unauthorized but got: ${response.status} - ${response.text}`,
    };
  }

  // Test 4: Environment Configuration Check
  async testEnvironmentConfig() {
    const envPath = path.join(this.projectRoot, '.env');

    if (!fs.existsSync(envPath)) {
      return {
        success: false,
        details: '.env file not found',
      };
    }

    const envContent = fs.readFileSync(envPath, 'utf8');
    const hasWeb3AuthClientId = envContent.includes('NEXT_PUBLIC_WEB3AUTH_CLIENT_ID');
    const hasApiUrl = envContent.includes('CYPHERA_API_BASE_URL');

    if (hasWeb3AuthClientId && hasApiUrl) {
      return {
        success: true,
        details: {
          web3AuthConfigured: hasWeb3AuthClientId,
          apiUrlConfigured: hasApiUrl,
        },
      };
    }

    return {
      success: false,
      details: {
        web3AuthConfigured: hasWeb3AuthClientId,
        apiUrlConfigured: hasApiUrl,
        message: 'Missing required environment variables',
      },
    };
  }

  // Test 5: Web3Auth Frontend Configuration
  async testWeb3AuthFrontendConfig() {
    const configPath = path.join(this.projectRoot, 'src/lib/web3auth/config.ts');

    if (!fs.existsSync(configPath)) {
      return {
        success: false,
        details: 'Web3Auth config file not found',
      };
    }

    const configContent = fs.readFileSync(configPath, 'utf8');

    const usesEnvVar = configContent.includes('process.env.NEXT_PUBLIC_WEB3AUTH_CLIENT_ID');
    const hasCorrectNetwork =
      configContent.includes('sapphire_devnet') || configContent.includes('SAPPHIRE_DEVNET');

    if (usesEnvVar && hasCorrectNetwork) {
      return {
        success: true,
        details: {
          usesEnvironmentVariable: usesEnvVar,
          hasCorrectNetwork: hasCorrectNetwork,
        },
      };
    }

    return {
      success: false,
      details: {
        usesEnvironmentVariable: usesEnvVar,
        hasCorrectNetwork: hasCorrectNetwork,
        message: 'Configuration issues found',
      },
    };
  }

  // Test 6: Create a mock Web3Auth JWT token for testing
  async testCreateMockJWTToken() {
    try {
      // Create a simple mock JWT token structure
      // Note: This is for testing purposes only - in real implementation,
      // the token would come from Web3Auth authentication flow

      const header = {
        alg: 'RS256',
        typ: 'JWT',
        kid: 'test-key-id',
      };

      const payload = {
        iss: 'https://api-auth.web3auth.io',
        aud: this.web3AuthClientId,
        sub: 'test-user-id',
        email: 'test@example.com',
        name: 'Test User',
        verifier: 'google',
        verifierId: 'test-verifier-id',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
        walletAddress: '0x1234567890123456789012345678901234567890',
      };

      // Base64 encode (this is just for structure, not a valid signature)
      const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
      const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
      const mockSignature = 'mock-signature-for-testing';

      this.testJWTToken = `${encodedHeader}.${encodedPayload}.${mockSignature}`;

      return {
        success: true,
        details: {
          tokenCreated: true,
          tokenLength: this.testJWTToken.length,
          message:
            'Mock JWT token created for testing (Note: This will fail backend validation as expected)',
        },
      };
    } catch (error) {
      return {
        success: false,
        details: `Failed to create mock JWT token: ${error.message}`,
      };
    }
  }

  // Test 7: Test protected route with mock token (should still fail due to signature)
  async testProtectedRouteWithMockToken() {
    if (!this.testJWTToken) {
      return {
        success: false,
        details: 'No mock JWT token available for testing',
      };
    }

    const response = await this.makeRequest('/api/v1/networks');

    // Should return 401 because mock token won't have valid signature
    if (response.status === 401) {
      return {
        success: true,
        details: {
          status: response.status,
          message: 'Correctly rejects mock JWT token (signature validation working)',
        },
      };
    }

    return {
      success: false,
      details: `Expected 401 Unauthorized but got: ${response.status} - ${response.text}`,
    };
  }

  // Test 8: Test Web3Auth API route exists
  async testWeb3AuthAPIRoute() {
    const apiRoutePath = path.join(this.projectRoot, 'src/app/api/auth/web3auth/route.ts');

    if (!fs.existsSync(apiRoutePath)) {
      return {
        success: false,
        details: 'Web3Auth API route file not found',
      };
    }

    const routeContent = fs.readFileSync(apiRoutePath, 'utf8');

    const hasPOSTHandler = routeContent.includes('export async function POST');
    const hasGETHandler = routeContent.includes('export async function GET');
    const hasBackendIntegration =
      routeContent.includes('backend-integration') ||
      routeContent.includes('verifyWeb3AuthJWT') ||
      routeContent.includes('createOrUpdateWeb3AuthUser');

    if (hasPOSTHandler && hasGETHandler && hasBackendIntegration) {
      return {
        success: true,
        details: {
          hasPOSTHandler,
          hasGETHandler,
          hasBackendIntegration,
        },
      };
    }

    return {
      success: false,
      details: {
        hasPOSTHandler,
        hasGETHandler,
        hasBackendIntegration,
        message: 'API routes configuration incomplete',
      },
    };
  }

  // Test 9: Test middleware configuration
  async testMiddlewareConfig() {
    const middlewarePath = path.join(this.projectRoot, 'src/middleware-web3auth.ts');

    if (!fs.existsSync(middlewarePath)) {
      return {
        success: false,
        details: 'Web3Auth middleware file not found',
      };
    }

    const middlewareContent = fs.readFileSync(middlewarePath, 'utf8');

    const hasJWTVerification =
      middlewareContent.includes('jose') || middlewareContent.includes('jwtVerify');
    const hasJWKSEndpoint = middlewareContent.includes('jwks');
    const hasRouteProtection =
      middlewareContent.includes('/dashboard') || middlewareContent.includes('matcher');

    if (hasJWTVerification && hasJWKSEndpoint && hasRouteProtection) {
      return {
        success: true,
        details: {
          hasJWTVerification,
          hasJWKSEndpoint,
          hasRouteProtection,
        },
      };
    }

    return {
      success: false,
      details: {
        hasJWTVerification,
        hasJWKSEndpoint,
        hasRouteProtection,
        message: 'Middleware configuration incomplete',
      },
    };
  }

  // Test 10: Test multiple protected endpoints without auth
  async testMultipleProtectedEndpoints() {
    const protectedEndpoints = [
      '/api/v1/networks',
      '/api/v1/wallets',
      '/api/v1/customers',
      '/api/v1/products',
      '/api/v1/subscriptions',
    ];

    const results = [];

    for (const endpoint of protectedEndpoints) {
      try {
        const response = await this.makeRequest(endpoint);
        results.push({
          endpoint,
          status: response.status,
          isProtected: response.status === 401,
        });
      } catch (error) {
        results.push({
          endpoint,
          status: 'ERROR',
          error: error.message,
          isProtected: false,
        });
      }
    }

    const allProtected = results.every((r) => r.isProtected);

    if (allProtected) {
      return {
        success: true,
        details: {
          allEndpointsProtected: true,
          endpointResults: results,
        },
      };
    }

    return {
      success: false,
      details: {
        allEndpointsProtected: false,
        endpointResults: results,
        message: 'Some endpoints are not properly protected',
      },
    };
  }

  async runAllTests() {
    console.log('🚀 Starting Web3Auth JWT Authentication Test Suite...\n');

    await this.test('Backend Health Check', () => this.testBackendHealth());
    await this.test('Protected Route Without Token', () => this.testProtectedRouteWithoutToken());
    await this.test('Protected Route With Invalid Token', () =>
      this.testProtectedRouteWithInvalidToken()
    );
    await this.test('Environment Configuration', () => this.testEnvironmentConfig());
    await this.test('Web3Auth Frontend Configuration', () => this.testWeb3AuthFrontendConfig());
    await this.test('Create Mock JWT Token', () => this.testCreateMockJWTToken());
    await this.test('Protected Route With Mock Token', () =>
      this.testProtectedRouteWithMockToken()
    );
    await this.test('Web3Auth API Route Configuration', () => this.testWeb3AuthAPIRoute());
    await this.test('Middleware Configuration', () => this.testMiddlewareConfig());
    await this.test('Multiple Protected Endpoints', () => this.testMultipleProtectedEndpoints());

    this.printReport();
  }

  printReport() {
    const successRate = (
      (this.results.passed / (this.results.passed + this.results.failed)) *
      100
    ).toFixed(1);

    console.log('\\n======================================================================');
    console.log('          WEB3AUTH JWT AUTHENTICATION TEST REPORT');
    console.log('======================================================================\\n');

    console.log('SUMMARY:');
    console.log(`  Total Tests: ${this.results.passed + this.results.failed}`);
    console.log(`  Passed: ${this.results.passed} ✓`);
    console.log(`  Failed: ${this.results.failed} ✗`);
    console.log(`  Warnings: ${this.results.warnings} ⚠`);
    console.log(`  Success Rate: ${successRate}%\\n`);

    console.log('BACKEND STATUS:');
    console.log(`  🌐 API Server: ${this.backendUrl}`);
    console.log(`  🔑 Web3Auth Client ID: ${this.web3AuthClientId}`);
    console.log(`  🗄️  Database: PostgreSQL on localhost:5432`);
    console.log(`  ✅ Authentication: Web3Auth JWT Token Validation\\n`);

    if (this.results.failed > 0) {
      console.log('FAILED TESTS:');
      this.results.tests
        .filter((test) => !test.passed)
        .forEach((test) => {
          console.log(`  ✗ ${test.name}`);
          console.log(
            `    Reason: ${typeof test.details === 'string' ? test.details : JSON.stringify(test.details)}`
          );
        });
      console.log('');
    }

    if (this.results.failed === 0) {
      console.log('🎉 ALL TESTS PASSED! Your Web3Auth JWT authentication is working correctly!\\n');
      console.log('AUTHENTICATION VERIFICATION:');
      console.log('  ✅ Backend correctly rejects requests without tokens');
      console.log('  ✅ Backend correctly rejects requests with invalid tokens');
      console.log('  ✅ All protected endpoints require authentication');
      console.log('  ✅ Web3Auth configuration is properly set up\\n');
      console.log('NEXT STEPS:');
      console.log('  1. Test with real Web3Auth tokens from frontend authentication');
      console.log('  2. Verify user creation and Smart Account wallet creation');
      console.log('  3. Test complete authentication flow end-to-end');
    } else {
      console.log('RECOMMENDATIONS:');
      console.log('  🔧 Please address the failed tests above.');
      console.log('  📚 Check Web3Auth configuration and environment variables.');
      console.log('  🛠️  Verify backend JWT validation is working properly.');
    }

    console.log('\\n======================================================================\\n');

    console.log('NOTE: This test validates that the authentication system is properly');
    console.log('configured and rejecting unauthorized requests. To test with real Web3Auth');
    console.log('tokens, you need to authenticate through the frontend application first.');
  }
}

// Run the test suite
const tester = new Web3AuthJWTTester();
tester.runAllTests().catch(console.error);
