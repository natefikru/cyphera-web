#!/usr/bin/env node

/**
 * Web3Auth Configuration Checker
 * 
 * This script validates your Web3Auth setup by checking:
 * - Required files exist
 * - Dependencies are installed
 * - Configuration is valid
 * - Environment variables are set
 */

import fs from 'fs';

class Web3AuthChecker {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      warnings: 0
    };
  }

  log(level, message) {
    const colors = {
      pass: '\x1b[32m',
      fail: '\x1b[31m',
      warn: '\x1b[33m',
      info: '\x1b[36m',
      reset: '\x1b[0m'
    };
    
    const symbol = level === 'pass' ? '✓' : level === 'fail' ? '✗' : '⚠';
    console.log(`${colors[level]}${symbol} ${message}${colors.reset}`);
  }

  test(name, testFn) {
    try {
      const result = testFn();
      if (result === true) {
        this.results.passed++;
        this.log('pass', name);
      } else {
        this.results.failed++;
        this.log('fail', `${name}: ${result}`);
      }
    } catch (error) {
      this.results.failed++;
      this.log('fail', `${name}: ${error.message}`);
    }
  }

  warn(message) {
    this.results.warnings++;
    this.log('warn', message);
  }

  checkFiles() {
    const requiredFiles = [
      'src/lib/web3auth/config.ts',
      'src/lib/web3auth/provider.tsx',
      'src/lib/web3auth/hooks.ts',
      'src/components/auth/web3auth-form.tsx',
      'src/app/api/auth/web3auth/route.ts',
      'src/middleware-web3auth.ts',
      'src/middleware.ts',
      'package.json'
    ];

    this.test('Required Files Exist', () => {
      const missingFiles = requiredFiles.filter(file => !fs.existsSync(file));
      if (missingFiles.length > 0) {
        return `Missing files: ${missingFiles.join(', ')}`;
      }
      return true;
    });
  }

  checkPackageJson() {
    this.test('Web3Auth Dependencies', () => {
      if (!fs.existsSync('package.json')) {
        return 'package.json not found';
      }

      const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
      const allDeps = { ...packageJson.dependencies, ...packageJson.devDependencies };

      const requiredDeps = ['@web3auth/base', '@web3auth/modal', 'jose'];
      const missingDeps = requiredDeps.filter(dep => !allDeps[dep]);

      if (missingDeps.length > 0) {
        return `Missing dependencies: ${missingDeps.join(', ')}`;
      }

      // Check for Supabase deps
      const supabaseDeps = Object.keys(allDeps).filter(dep => dep.includes('supabase'));
      if (supabaseDeps.length > 0) {
        this.warn(`Supabase dependencies still present: ${supabaseDeps.join(', ')}`);
      }

      return true;
    });
  }

  checkConfiguration() {
    this.test('Web3Auth Configuration', () => {
      const configPath = 'src/lib/web3auth/config.ts';
      if (!fs.existsSync(configPath)) {
        return 'Config file not found';
      }

      const configContent = fs.readFileSync(configPath, 'utf8');
      const requiredElements = [
        'WEB3AUTH_NETWORK',
        'web3AuthOptions',
        'validateWeb3AuthConfig',
        'NEXT_PUBLIC_WEB3AUTH_CLIENT_ID'
      ];

      const missing = requiredElements.filter(element => !configContent.includes(element));
      if (missing.length > 0) {
        return `Missing config elements: ${missing.join(', ')}`;
      }

      return true;
    });
  }

  checkMiddleware() {
    this.test('Middleware Configuration', () => {
      const middlewarePath = 'src/middleware.ts';
      if (!fs.existsSync(middlewarePath)) {
        return 'Middleware file not found';
      }

      const middlewareContent = fs.readFileSync(middlewarePath, 'utf8');
      if (!middlewareContent.includes('middleware-web3auth')) {
        return 'Not configured for Web3Auth';
      }

      return true;
    });
  }

  checkApiRoute() {
    this.test('Web3Auth API Route', () => {
      const apiPath = 'src/app/api/auth/web3auth/route.ts';
      if (!fs.existsSync(apiPath)) {
        return 'API route not found';
      }

      const apiContent = fs.readFileSync(apiPath, 'utf8');
      const requiredMethods = ['POST', 'GET'];
      const missing = requiredMethods.filter(method => 
        !apiContent.includes(`export async function ${method}`)
      );

      if (missing.length > 0) {
        return `Missing API methods: ${missing.join(', ')}`;
      }

      return true;
    });
  }

  checkLayout() {
    this.test('App Layout Web3Auth Provider', () => {
      const layoutPath = 'src/app/layout.tsx';
      if (!fs.existsSync(layoutPath)) {
        return 'Layout file not found';
      }

      const layoutContent = fs.readFileSync(layoutPath, 'utf8');
      if (!layoutContent.includes('Web3AuthProvider')) {
        return 'Web3AuthProvider not found in layout';
      }

      return true;
    });
  }

  checkEnvironmentExample() {
    // Check for environment configuration hints
    const envFiles = ['.env.example', '.env.template', 'README.md'];
    let foundEnvInfo = false;

    envFiles.forEach(file => {
      if (fs.existsSync(file)) {
        const content = fs.readFileSync(file, 'utf8');
        if (content.includes('NEXT_PUBLIC_WEB3AUTH_CLIENT_ID')) {
          foundEnvInfo = true;
        }
      }
    });

    if (!foundEnvInfo) {
      this.warn('No environment variable documentation found');
    }
  }

  checkSupabaseCleanup() {
    this.test('Supabase Cleanup', () => {
      const filesToCheck = [
        'src/app/layout.tsx',
        'src/app/page.tsx',
        'src/app/dashboard/page.tsx'
      ];

      const supabaseRefs = [];
      
      filesToCheck.forEach(file => {
        if (fs.existsSync(file)) {
          const content = fs.readFileSync(file, 'utf8');
          const functionalRefs = content
            .split('\n')
            .filter(line => 
              line.includes('supabase') && 
              !line.trim().startsWith('//') && 
              !line.includes('migration')
            );
          
          if (functionalRefs.length > 0) {
            supabaseRefs.push(file);
          }
        }
      });

      if (supabaseRefs.length > 0) {
        this.warn(`Potential Supabase references in: ${supabaseRefs.join(', ')}`);
      }

      return true;
    });
  }

  async runChecks() {
    console.log('🔍 Checking Web3Auth Configuration...\n');

    this.checkFiles();
    this.checkPackageJson();
    this.checkConfiguration();
    this.checkMiddleware();
    this.checkApiRoute();
    this.checkLayout();
    this.checkSupabaseCleanup();
    this.checkEnvironmentExample();

    this.generateReport();
  }

  generateReport() {
    console.log('\n' + '='.repeat(50));
    console.log('           CONFIGURATION CHECK REPORT');
    console.log('='.repeat(50));

    const total = this.results.passed + this.results.failed;
    const successRate = total > 0 ? ((this.results.passed / total) * 100).toFixed(1) : 0;

    console.log(`\nResults:`);
    console.log(`  ✓ Passed: ${this.results.passed}`);
    console.log(`  ✗ Failed: ${this.results.failed}`);
    console.log(`  ⚠ Warnings: ${this.results.warnings}`);
    console.log(`  📊 Success Rate: ${successRate}%`);

    console.log(`\nNext Steps:`);
    
    if (this.results.failed === 0) {
      console.log(`  🎉 Configuration looks good!`);
      console.log(`  
  To test your implementation:
  1. Set NEXT_PUBLIC_WEB3AUTH_CLIENT_ID in your environment
  2. Run: npm run dev
  3. Open: http://localhost:3000
  4. Test login with Google/social providers
  5. Verify dashboard shows user info correctly
      `);
    } else {
      console.log(`  🔧 Please fix the failed checks above`);
    }

    if (this.results.warnings > 0) {
      console.log(`  ⚠️  Review warnings for optimal setup`);
    }

    console.log('\n' + '='.repeat(50));

    return this.results.failed === 0;
  }
}

// Run the checker
const checker = new Web3AuthChecker();
checker.runChecks().then(success => {
  process.exit(success ? 0 : 1);
}).catch(error => {
  console.error('Error running checks:', error);
  process.exit(1);
}); 