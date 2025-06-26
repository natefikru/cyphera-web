#!/usr/bin/env node

/**
 * Test script to verify Web3Auth authentication flow
 * This script tests the backend API endpoints and middleware
 */

const API_BASE = 'http://localhost:3000';

class AuthFlowTest {
  constructor() {
    this.testResults = [];
  }

  log(message, data = null) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${message}`);
    if (data) {
      console.log('  Data:', JSON.stringify(data, null, 2));
    }
  }

  async test(name, testFn) {
    this.log(`Testing: ${name}`);
    try {
      const result = await testFn();
      this.log(`✅ PASS: ${name}`, result);
      this.testResults.push({ name, status: 'PASS', result });
      return result;
    } catch (error) {
      this.log(`❌ FAIL: ${name}`, { error: error.message });
      this.testResults.push({ name, status: 'FAIL', error: error.message });
      throw error;
    }
  }

  async testRootPage() {
    const response = await fetch(`${API_BASE}/`);
    const html = await response.text();

    return {
      status: response.status,
      hasLoginForm: html.includes('Welcome to Cyphera'),
      hasWeb3AuthProvider: html.includes('Web3AuthProvider'),
      hasDebugSection: html.includes('Debug Info'),
    };
  }

  async testMiddleware() {
    // Test middleware with unauthenticated request to protected route
    const response = await fetch(`${API_BASE}/dashboard`, {
      redirect: 'manual',
    });

    return {
      status: response.status,
      redirected: response.status === 302 || response.status === 307,
      location: response.headers.get('location'),
    };
  }

  async testAuthAPI() {
    // Test the auth API with mock data
    const mockUserInfo = {
      email: 'test@example.com',
      name: 'Test User',
      profileImage: 'https://example.com/avatar.jpg',
    };

    const response = await fetch(`${API_BASE}/api/auth/web3auth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userInfo: mockUserInfo,
        token: null, // No token for this test
      }),
    });

    const data = await response.json();

    return {
      status: response.status,
      response: data,
      hasError: !!data.error,
      errorMessage: data.error,
    };
  }

  async testStaticAssets() {
    const iconResponse = await fetch(`${API_BASE}/icon.png`);

    return {
      iconStatus: iconResponse.status,
      iconRedirected: iconResponse.redirected,
    };
  }

  async runAllTests() {
    this.log('🚀 Starting Web3Auth Authentication Flow Tests...\n');

    try {
      await this.test('Root Page Accessibility', () => this.testRootPage());
      await this.test('Middleware Protection', () => this.testMiddleware());
      await this.test('Auth API Endpoint', () => this.testAuthAPI());
      await this.test('Static Asset Handling', () => this.testStaticAssets());
    } catch (error) {
      this.log('Test suite encountered an error', { error: error.message });
    }

    this.generateReport();
  }

  generateReport() {
    const passed = this.testResults.filter((r) => r.status === 'PASS').length;
    const failed = this.testResults.filter((r) => r.status === 'FAIL').length;
    const total = this.testResults.length;

    console.log('\n' + '='.repeat(60));
    console.log('                 TEST REPORT');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${total}`);
    console.log(`Passed: ${passed} ✅`);
    console.log(`Failed: ${failed} ❌`);
    console.log(`Success Rate: ${((passed / total) * 100).toFixed(1)}%`);
    console.log('='.repeat(60));

    if (failed > 0) {
      console.log('\nFAILED TESTS:');
      this.testResults
        .filter((r) => r.status === 'FAIL')
        .forEach((test) => {
          console.log(`  ❌ ${test.name}: ${test.error}`);
        });
    }

    console.log('\nNEXT STEPS:');
    console.log('1. Open browser to http://localhost:3000');
    console.log('2. Check browser console for debug logs');
    console.log('3. Try logging in with Google/Discord/GitHub');
    console.log('4. Monitor server logs for authentication flow');
    console.log('5. Verify redirect to onboarding page');
  }
}

// Run the tests
const tester = new AuthFlowTest();
tester.runAllTests().catch(console.error);
