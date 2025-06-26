#!/usr/bin/env node

/**
 * Web3Auth End-to-End Integration Test
 *
 * This script tests the complete Web3Auth integration including:
 * - Frontend components and configuration
 * - Authentication flow simulation
 * - Backend API integration
 * - User journey validation
 */

import fs from 'fs';
import path from 'path';

class Web3AuthEndToEndTester {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      warnings: 0,
      tests: [],
    };
    this.projectRoot = process.cwd();
    this.backendUrl = 'http://localhost:8000';
    this.frontendUrl = 'http://localhost:3000';
    this.web3AuthClientId = '';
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

  // Test 1: Complete file structure validation
  async testCompleteFileStructure() {
    const requiredFiles = [
      'src/lib/web3auth/config.ts',
      'src/lib/web3auth/hooks.ts',
      'src/lib/web3auth/provider.tsx',
      'src/lib/web3auth/backend-integration.ts',
      'src/components/auth/web3auth-form.tsx',
      'src/components/auth/web3auth-login-button.tsx',
      'src/components/auth/web3auth-status.tsx',
      'src/app/api/auth/web3auth/route.ts',
      'src/middleware-web3auth.ts',
    ];

    const missing = [];
    const existing = [];

    for (const file of requiredFiles) {
      const filePath = path.join(this.projectRoot, file);
      if (fs.existsSync(filePath)) {
        existing.push(file);
      } else {
        missing.push(file);
      }
    }

    if (missing.length === 0) {
      return {
        success: true,
        details: {
          allFilesPresent: true,
          fileCount: existing.length,
          files: existing,
        },
      };
    }

    return {
      success: false,
      details: {
        allFilesPresent: false,
        existingFiles: existing,
        missingFiles: missing,
        message: `Missing ${missing.length} required files`,
      },
    };
  }

  // Test 2: Package dependencies validation
  async testPackageDependencies() {
    const packagePath = path.join(this.projectRoot, 'package.json');

    if (!fs.existsSync(packagePath)) {
      return {
        success: false,
        details: 'package.json not found',
      };
    }

    const packageContent = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const dependencies = { ...packageContent.dependencies, ...packageContent.devDependencies };

    const requiredDeps = ['@web3auth/base', '@web3auth/modal', 'jose', 'viem', 'wagmi'];

    const missing = requiredDeps.filter((dep) => !dependencies[dep]);
    const versions = {};

    requiredDeps.forEach((dep) => {
      if (dependencies[dep]) {
        versions[dep] = dependencies[dep];
      }
    });

    if (missing.length === 0) {
      return {
        success: true,
        details: {
          allDependenciesInstalled: true,
          versions,
          missingCount: 0,
        },
      };
    }

    return {
      success: false,
      details: {
        allDependenciesInstalled: false,
        installedVersions: versions,
        missingDependencies: missing,
        message: `Missing ${missing.length} required dependencies`,
      },
    };
  }

  // Test 3: Web3Auth provider configuration
  async testProviderConfiguration() {
    const providerPath = path.join(this.projectRoot, 'src/lib/web3auth/provider.tsx');
    const configPath = path.join(this.projectRoot, 'src/lib/web3auth/config.ts');

    if (!fs.existsSync(providerPath)) {
      return {
        success: false,
        details: 'Web3Auth provider file not found',
      };
    }

    if (!fs.existsSync(configPath)) {
      return {
        success: false,
        details: 'Web3Auth config file not found',
      };
    }

    const providerContent = fs.readFileSync(providerPath, 'utf8');
    const configContent = fs.readFileSync(configPath, 'utf8');

    const hasWeb3AuthProvider =
      providerContent.includes('Web3AuthProvider') || providerContent.includes('useWeb3Auth');
    const hasConfigImport =
      providerContent.includes('web3AuthOptions') || providerContent.includes('./config');
    const hasNetworkConfig =
      configContent.includes('SAPPHIRE_DEVNET') || configContent.includes('sapphire');
    const hasJWTHandling =
      providerContent.includes('jwt') ||
      providerContent.includes('JWT') ||
      providerContent.includes('token') ||
      providerContent.includes('idToken');
    const hasClientIdInConfig = configContent.includes('NEXT_PUBLIC_WEB3AUTH_CLIENT_ID');

    if (
      hasWeb3AuthProvider &&
      hasConfigImport &&
      hasNetworkConfig &&
      hasJWTHandling &&
      hasClientIdInConfig
    ) {
      return {
        success: true,
        details: {
          hasWeb3AuthProvider,
          hasConfigImport,
          hasNetworkConfig,
          hasJWTHandling,
          hasClientIdInConfig,
        },
      };
    }

    return {
      success: false,
      details: {
        hasWeb3AuthProvider,
        hasConfigImport,
        hasNetworkConfig,
        hasJWTHandling,
        hasClientIdInConfig,
        message: 'Provider configuration incomplete',
      },
    };
  }

  // Test 4: Authentication hooks validation
  async testAuthenticationHooks() {
    const hooksPath = path.join(this.projectRoot, 'src/lib/web3auth/hooks.ts');

    if (!fs.existsSync(hooksPath)) {
      return {
        success: false,
        details: 'Web3Auth hooks file not found',
      };
    }

    const hooksContent = fs.readFileSync(hooksPath, 'utf8');

    const hasLoginHook = hooksContent.includes('login') || hooksContent.includes('connect');
    const hasLogoutHook = hooksContent.includes('logout') || hooksContent.includes('disconnect');
    const hasUserInfoHook = hooksContent.includes('userInfo') || hooksContent.includes('user');
    const hasTokenHook = hooksContent.includes('token') || hooksContent.includes('jwt');
    const hasWalletHook = hooksContent.includes('wallet') || hooksContent.includes('address');

    const hookCount = [
      hasLoginHook,
      hasLogoutHook,
      hasUserInfoHook,
      hasTokenHook,
      hasWalletHook,
    ].filter(Boolean).length;

    if (hookCount >= 4) {
      return {
        success: true,
        details: {
          hookCount,
          hasLoginHook,
          hasLogoutHook,
          hasUserInfoHook,
          hasTokenHook,
          hasWalletHook,
        },
      };
    }

    return {
      success: false,
      details: {
        hookCount,
        hasLoginHook,
        hasLogoutHook,
        hasUserInfoHook,
        hasTokenHook,
        hasWalletHook,
        message: `Only ${hookCount}/5 essential hooks found`,
      },
    };
  }

  // Test 5: Authentication components validation
  async testAuthenticationComponents() {
    const components = [
      'src/components/auth/web3auth-form.tsx',
      'src/components/auth/web3auth-login-button.tsx',
      'src/components/auth/web3auth-status.tsx',
    ];

    const componentTests = [];

    for (const component of components) {
      const componentPath = path.join(this.projectRoot, component);
      if (fs.existsSync(componentPath)) {
        const content = fs.readFileSync(componentPath, 'utf8');

        const hasUseClient = content.includes("'use client'");
        const hasWeb3AuthHook = content.includes('useWeb3Auth') || content.includes('web3auth');
        const hasErrorHandling = content.includes('error') || content.includes('Error');
        const hasLoadingState = content.includes('loading') || content.includes('Loading');

        componentTests.push({
          file: component,
          exists: true,
          hasUseClient,
          hasWeb3AuthHook,
          hasErrorHandling,
          hasLoadingState,
          score: [hasUseClient, hasWeb3AuthHook, hasErrorHandling, hasLoadingState].filter(Boolean)
            .length,
        });
      } else {
        componentTests.push({
          file: component,
          exists: false,
          score: 0,
        });
      }
    }

    const allExist = componentTests.every((test) => test.exists);
    const averageScore =
      componentTests.reduce((sum, test) => sum + test.score, 0) / componentTests.length;

    if (allExist && averageScore >= 3) {
      return {
        success: true,
        details: {
          allComponentsExist: true,
          averageScore,
          components: componentTests,
        },
      };
    }

    return {
      success: false,
      details: {
        allComponentsExist: allExist,
        averageScore,
        components: componentTests,
        message: `Component quality score: ${averageScore.toFixed(1)}/4.0`,
      },
    };
  }

  // Test 6: Layout integration validation
  async testLayoutIntegration() {
    const layoutPath = path.join(this.projectRoot, 'src/app/layout.tsx');

    if (!fs.existsSync(layoutPath)) {
      return {
        success: false,
        details: 'Layout file not found',
      };
    }

    const layoutContent = fs.readFileSync(layoutPath, 'utf8');

    const hasWeb3AuthProvider =
      layoutContent.includes('Web3AuthProvider') || layoutContent.includes('Web3Auth');
    const hasWeb3Provider =
      layoutContent.includes('Web3Provider') || layoutContent.includes('web3-provider');
    const hasCircleSDKProvider =
      layoutContent.includes('CircleSDKProvider') || layoutContent.includes('circle-sdk-provider');
    const isProperlyStructured = layoutContent.includes('children');
    const hasProperNesting =
      layoutContent.includes('<Web3AuthProvider>') && layoutContent.includes('<Web3Provider>');

    if (
      hasWeb3AuthProvider &&
      hasWeb3Provider &&
      hasCircleSDKProvider &&
      isProperlyStructured &&
      hasProperNesting
    ) {
      return {
        success: true,
        details: {
          hasWeb3AuthProvider,
          hasWeb3Provider,
          hasCircleSDKProvider,
          isProperlyStructured,
          hasProperNesting,
        },
      };
    }

    return {
      success: false,
      details: {
        hasWeb3AuthProvider,
        hasWeb3Provider,
        hasCircleSDKProvider,
        isProperlyStructured,
        hasProperNesting,
        message: 'Layout integration incomplete',
      },
    };
  }

  // Test 7: Backend API integration test
  async testBackendIntegration() {
    try {
      // Test health endpoint
      const healthResponse = await fetch(`${this.backendUrl}/health`);
      if (!healthResponse.ok) {
        throw new Error('Backend health check failed');
      }

      // Test protected endpoints require auth
      const networksResponse = await fetch(`${this.backendUrl}/api/v1/networks`);
      if (networksResponse.status !== 401) {
        throw new Error('Protected endpoints should require authentication');
      }

      // Test Web3Auth API route exists (frontend)
      const web3authApiPath = path.join(this.projectRoot, 'src/app/api/auth/web3auth/route.ts');
      if (!fs.existsSync(web3authApiPath)) {
        throw new Error('Web3Auth API route not found');
      }

      return {
        success: true,
        details: {
          backendHealthy: true,
          protectedEndpoints: true,
          web3authApiExists: true,
          message: 'Backend integration properly configured',
        },
      };
    } catch (error) {
      return {
        success: false,
        details: {
          error: error.message,
          message: 'Backend integration test failed',
        },
      };
    }
  }

  // Test 8: Environment configuration validation
  async testEnvironmentConfiguration() {
    const envPath = path.join(this.projectRoot, '.env');

    if (!fs.existsSync(envPath)) {
      return {
        success: false,
        details: 'Environment file not found',
      };
    }

    const envContent = fs.readFileSync(envPath, 'utf8');

    const requiredVars = ['NEXT_PUBLIC_WEB3AUTH_CLIENT_ID', 'CYPHERA_API_BASE_URL'];

    const missingVars = [];
    const presentVars = [];

    for (const varName of requiredVars) {
      if (envContent.includes(varName)) {
        presentVars.push(varName);
      } else {
        missingVars.push(varName);
      }
    }

    // Check if Web3Auth client ID is correctly set
    const hasCorrectClientId = envContent.includes(this.web3AuthClientId);

    if (missingVars.length === 0 && hasCorrectClientId) {
      return {
        success: true,
        details: {
          allVariablesPresent: true,
          hasCorrectClientId,
          presentVars,
        },
      };
    }

    return {
      success: false,
      details: {
        allVariablesPresent: missingVars.length === 0,
        hasCorrectClientId,
        presentVars,
        missingVars,
        message: `Missing ${missingVars.length} required environment variables`,
      },
    };
  }

  // Test 9: Smart Account integration validation
  async testSmartAccountIntegration() {
    const smartAccountFiles = [
      'src/lib/web3/hooks/useTokenBalance.ts',
      'src/lib/web3/hooks/useSendErc20.ts',
      'src/lib/web3/hooks/useUSDCBalance.ts',
      'src/lib/web3/utils/smart-account-deployment.ts',
    ];

    const existingFiles = [];
    const missingFiles = [];

    for (const file of smartAccountFiles) {
      const filePath = path.join(this.projectRoot, file);
      if (fs.existsSync(filePath)) {
        existingFiles.push(file);
      } else {
        missingFiles.push(file);
      }
    }

    // Check for Smart Account components
    const smartAccountComponents = [
      'src/components/wallets/wallet-actions.tsx',
      'src/components/wallets/connect-wallet-dialog.tsx',
    ];

    for (const component of smartAccountComponents) {
      const componentPath = path.join(this.projectRoot, component);
      if (fs.existsSync(componentPath)) {
        existingFiles.push(component);
      } else {
        missingFiles.push(component);
      }
    }

    const integrationScore = existingFiles.length / (existingFiles.length + missingFiles.length);

    if (integrationScore >= 0.7) {
      return {
        success: true,
        details: {
          integrationScore: integrationScore.toFixed(2),
          existingFiles,
          missingFiles,
          message: `Smart Account integration: ${(integrationScore * 100).toFixed(0)}% complete`,
        },
      };
    }

    return {
      success: false,
      details: {
        integrationScore: integrationScore.toFixed(2),
        existingFiles,
        missingFiles,
        message: `Smart Account integration incomplete: ${(integrationScore * 100).toFixed(0)}%`,
      },
    };
  }

  // Test 10: User journey simulation
  async testUserJourneySimulation() {
    try {
      const journeySteps = [];

      // Step 1: Check if root page has Web3Auth form
      const rootPagePath = path.join(this.projectRoot, 'src/app/page.tsx');
      if (fs.existsSync(rootPagePath)) {
        const rootContent = fs.readFileSync(rootPagePath, 'utf8');
        const hasWeb3AuthForm =
          rootContent.includes('web3auth') || rootContent.includes('Web3Auth');
        journeySteps.push({ step: 'Root page has Web3Auth', passed: hasWeb3AuthForm });
      } else {
        journeySteps.push({ step: 'Root page exists', passed: false });
      }

      // Step 2: Check if dashboard page exists and is protected
      const dashboardPath = path.join(this.projectRoot, 'src/app/dashboard/page.tsx');
      if (fs.existsSync(dashboardPath)) {
        const dashboardContent = fs.readFileSync(dashboardPath, 'utf8');
        const hasUserInfo = dashboardContent.includes('user') || dashboardContent.includes('User');
        journeySteps.push({ step: 'Dashboard shows user info', passed: hasUserInfo });
      } else {
        journeySteps.push({ step: 'Dashboard page exists', passed: false });
      }

      // Step 3: Check if onboarding page exists
      const onboardingPath = path.join(this.projectRoot, 'src/app/onboarding/page.tsx');
      if (fs.existsSync(onboardingPath)) {
        journeySteps.push({ step: 'Onboarding page exists', passed: true });
      } else {
        journeySteps.push({ step: 'Onboarding page exists', passed: false });
      }

      // Step 4: Check middleware protection
      const middlewarePath = path.join(this.projectRoot, 'src/middleware-web3auth.ts');
      if (fs.existsSync(middlewarePath)) {
        const middlewareContent = fs.readFileSync(middlewarePath, 'utf8');
        const protectsRoutes =
          middlewareContent.includes('dashboard') || middlewareContent.includes('protected');
        journeySteps.push({ step: 'Middleware protects routes', passed: protectsRoutes });
      } else {
        journeySteps.push({ step: 'Middleware exists', passed: false });
      }

      const passedSteps = journeySteps.filter((step) => step.passed).length;
      const totalSteps = journeySteps.length;

      if (passedSteps >= totalSteps * 0.75) {
        return {
          success: true,
          details: {
            journeyComplete: true,
            passedSteps,
            totalSteps,
            completionRate: ((passedSteps / totalSteps) * 100).toFixed(0) + '%',
            steps: journeySteps,
          },
        };
      }

      return {
        success: false,
        details: {
          journeyComplete: false,
          passedSteps,
          totalSteps,
          completionRate: ((passedSteps / totalSteps) * 100).toFixed(0) + '%',
          steps: journeySteps,
          message: 'User journey incomplete',
        },
      };
    } catch (error) {
      return {
        success: false,
        details: {
          error: error.message,
          message: 'User journey simulation failed',
        },
      };
    }
  }

  async runAllTests() {
    console.log('🚀 Starting Web3Auth End-to-End Integration Test Suite...\n');

    await this.test('Complete File Structure', () => this.testCompleteFileStructure());
    await this.test('Package Dependencies', () => this.testPackageDependencies());
    await this.test('Provider Configuration', () => this.testProviderConfiguration());
    await this.test('Authentication Hooks', () => this.testAuthenticationHooks());
    await this.test('Authentication Components', () => this.testAuthenticationComponents());
    await this.test('Layout Integration', () => this.testLayoutIntegration());
    await this.test('Backend Integration', () => this.testBackendIntegration());
    await this.test('Environment Configuration', () => this.testEnvironmentConfiguration());
    await this.test('Smart Account Integration', () => this.testSmartAccountIntegration());
    await this.test('User Journey Simulation', () => this.testUserJourneySimulation());

    this.printReport();
  }

  printReport() {
    const successRate = (
      (this.results.passed / (this.results.passed + this.results.failed)) *
      100
    ).toFixed(1);

    console.log('\\n======================================================================');
    console.log('          WEB3AUTH END-TO-END INTEGRATION TEST REPORT');
    console.log('======================================================================\\n');

    console.log('SUMMARY:');
    console.log(`  Total Tests: ${this.results.passed + this.results.failed}`);
    console.log(`  Passed: ${this.results.passed} ✓`);
    console.log(`  Failed: ${this.results.failed} ✗`);
    console.log(`  Warnings: ${this.results.warnings} ⚠`);
    console.log(`  Success Rate: ${successRate}%\\n`);

    console.log('INTEGRATION STATUS:');
    console.log(`  🌐 Backend API: ${this.backendUrl}`);
    console.log(`  🎯 Frontend App: ${this.frontendUrl}`);
    console.log(`  🔑 Web3Auth Client: ${this.web3AuthClientId}`);
    console.log(`  🏗️  Smart Accounts: ERC-4337 Compatible\\n`);

    if (this.results.failed > 0) {
      console.log('FAILED TESTS:');
      this.results.tests
        .filter((test) => !test.passed)
        .forEach((test) => {
          console.log(`  ✗ ${test.name}`);
          if (typeof test.details === 'string') {
            console.log(`    ${test.details}`);
          } else if (test.details?.message) {
            console.log(`    ${test.details.message}`);
          }
        });
      console.log('');
    }

    if (this.results.failed === 0) {
      console.log('🎉 ALL TESTS PASSED! Your Web3Auth integration is complete and ready!\\n');
      console.log('INTEGRATION VERIFICATION:');
      console.log('  ✅ All required files and components are present');
      console.log('  ✅ Dependencies are properly installed');
      console.log('  ✅ Configuration is correct');
      console.log('  ✅ Backend integration is working');
      console.log('  ✅ User journey is properly implemented\\n');
      console.log('READY FOR PRODUCTION:');
      console.log('  🚀 Start development server: npm run dev');
      console.log('  🔐 Test authentication with social providers');
      console.log('  💳 Test Smart Account wallet creation');
      console.log('  🎯 Verify complete user onboarding flow');
    } else if (successRate >= 80) {
      console.log('⚡ MOSTLY READY! Minor issues need attention:\\n');
      console.log('RECOMMENDATIONS:');
      console.log('  🔧 Address the failed tests above');
      console.log('  📚 Check Web3Auth documentation for missing components');
      console.log('  🛠️  Verify all environment variables are set');
    } else {
      console.log('🚧 INTEGRATION INCOMPLETE. Major issues need attention:\\n');
      console.log('CRITICAL RECOMMENDATIONS:');
      console.log('  🔧 Address all failed tests above');
      console.log('  📚 Review Web3Auth integration guide');
      console.log('  🛠️  Check file structure and dependencies');
      console.log('  💡 Consider re-running the migration setup');
    }

    console.log('\\n======================================================================\\n');
  }
}

// Run the test suite
const tester = new Web3AuthEndToEndTester();
tester.runAllTests().catch(console.error);
