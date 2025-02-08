resource "aws_amplify_app" "next_app" {
  name         = var.app_name
  repository   = var.repository_url
  platform     = "WEB_COMPUTE"
  enable_auto_branch_creation = false
  enable_branch_auto_deletion = false

  # GitHub App authentication is handled through the AWS Console
  # The GitHub App installation will automatically configure the repository access

  # Enable CloudWatch logging
  enable_branch_auto_build = true
  enable_basic_auth       = false
  build_spec             = <<-EOT
    version: 1
    frontend:
      phases:
        preBuild:
          commands:
            - npm install -g pnpm
            - pnpm install
        build:
          commands:
            # Set NODE_ENV for production build
            - export NODE_ENV=production
            # Debug environment variables
            - 'echo "Debugging environment variables"'
            - 'echo "AUTH0_SECRET=$AUTH0_SECRET"'
            - 'echo "AUTH0_BASE_URL=$AUTH0_BASE_URL"'
            - 'echo "AUTH0_ISSUER_BASE_URL=$AUTH0_ISSUER_BASE_URL"'
            - 'echo "AUTH0_CLIENT_ID=$AUTH0_CLIENT_ID"'
            - 'echo "AUTH0_CLIENT_SECRET=$AUTH0_CLIENT_SECRET"'
            - 'echo "AUTH0_COOKIE_DOMAIN=$AUTH0_COOKIE_DOMAIN"'
            - 'echo "AUTH0_COOKIE_SECURE=$AUTH0_COOKIE_SECURE"'
            - 'echo "AUTH0_COOKIE_SAME_SITE=$AUTH0_COOKIE_SAME_SITE"'
            - 'echo "AUTH0_REDIRECT_URI=$AUTH0_REDIRECT_URI"'
            - 'echo "AUTH0_CALLBACK_URL=$AUTH0_CALLBACK_URL"'
            - 'echo "AUTH0_LOGOUT_URL=$AUTH0_LOGOUT_URL"'
            - 'echo "AUTH0_POST_LOGOUT_REDIRECT_URI=$AUTH0_POST_LOGOUT_REDIRECT_URI"'
            - 'echo "AUTH0_SCOPE=$AUTH0_SCOPE"'
            - 'echo "AUTH0_RESPONSE_TYPE=$AUTH0_RESPONSE_TYPE"'
            - 'echo "AUTH0_PROMPT=$AUTH0_PROMPT"'
            - 'echo "CYPHERA_API_KEY=$CYPHERA_API_KEY"'
            - 'echo "CYPHERA_API_URL=$CYPHERA_API_URL"'
            # Create env file before build
            - echo "AUTH0_SECRET=$AUTH0_SECRET" >> .env
            - echo "AUTH0_BASE_URL=$AUTH0_BASE_URL" >> .env
            - echo "AUTH0_ISSUER_BASE_URL=$AUTH0_ISSUER_BASE_URL" >> .env
            - echo "AUTH0_CLIENT_ID=$AUTH0_CLIENT_ID" >> .env
            - echo "AUTH0_CLIENT_SECRET=$AUTH0_CLIENT_SECRET" >> .env
            
            # Cookie Configuration
            - echo "AUTH0_COOKIE_DOMAIN=$AUTH0_COOKIE_DOMAIN" >> .env
            - echo "AUTH0_COOKIE_SECURE=$AUTH0_COOKIE_SECURE" >> .env
            - echo "AUTH0_COOKIE_SAME_SITE=$AUTH0_COOKIE_SAME_SITE" >> .env
            - echo "AUTH0_COOKIE_PATH=$AUTH0_COOKIE_PATH" >> .env
            - echo "AUTH0_COOKIE_HTTP_ONLY=$AUTH0_COOKIE_HTTP_ONLY" >> .env
            
            # Session Configuration
            - echo "AUTH0_SESSION_ABSOLUTE_DURATION=$AUTH0_SESSION_ABSOLUTE_DURATION" >> .env
            - echo "AUTH0_SESSION_NAME=$AUTH0_SESSION_NAME" >> .env
            
            # URLs and Scopes
            - echo "AUTH0_REDIRECT_URI=$AUTH0_REDIRECT_URI" >> .env
            - echo "AUTH0_POST_LOGOUT_REDIRECT_URI=$AUTH0_POST_LOGOUT_REDIRECT_URI" >> .env
            - echo "AUTH0_SCOPE=$AUTH0_SCOPE" >> .env
            - echo "AUTH0_CALLBACK_URL=$AUTH0_CALLBACK_URL" >> .env
            - echo "AUTH0_LOGOUT_URL=$AUTH0_LOGOUT_URL" >> .env
            
            # PKCE Configuration
            - echo "AUTH0_RESPONSE_TYPE=$AUTH0_RESPONSE_TYPE" >> .env
            - echo "AUTH0_CODE_CHALLENGE_METHOD=$AUTH0_CODE_CHALLENGE_METHOD" >> .env
            - echo "AUTH0_PKCE=$AUTH0_PKCE" >> .env
            
            # State Management
            - echo "AUTH0_STATE_STORE=$AUTH0_STATE_STORE" >> .env
            - echo "AUTH0_COOKIE_SECRET=$AUTH0_COOKIE_SECRET" >> .env
            
            # Additional Security Settings
            - echo "AUTH0_ENABLE_TELEMETRY=$AUTH0_ENABLE_TELEMETRY" >> .env
            - echo "AUTH0_SECURE_COOKIES=$AUTH0_SECURE_COOKIES" >> .env
            
            # Advanced Settings
            - echo "AUTH0_CLOCK_TOLERANCE=$AUTH0_CLOCK_TOLERANCE" >> .env
            - echo "AUTH0_MAX_AGE=$AUTH0_MAX_AGE" >> .env
            - echo "AUTH0_VERIFY_CLIENT_CERTIFICATES=$AUTH0_VERIFY_CLIENT_CERTIFICATES" >> .env
            # Show contents of .env file
            - 'echo "Contents of .env file"'
            - cat .env
            # Build the application with standalone output
            - pnpm run build
            # Create necessary directories
            - mkdir -p .next/standalone
            - mkdir -p .next/static
            - mkdir -p public
            # Copy necessary files and directories
            - cp -r .next/static .next/standalone/ || true
            - if [ -d "public" ]; then cp -r public .next/standalone/; fi
            # Copy env file to all necessary locations
            - cp .env .next/standalone/.env
            - cp .env .next/server/.env
            - cp .env .next/.env
            # Verify env files were copied correctly
            - 'echo "Verifying .env files"'
            - 'echo "Standalone .env"'
            - cat .next/standalone/.env
            - 'echo "Server .env"'
            - cat .next/server/.env
            - 'echo "Next .env"'
            - cat .next/.env
            # Copy additional required files
            - cp next.config.js .next/standalone/
            - cp package.json .next/standalone/
      artifacts:
        baseDirectory: .next
        files:
          - '**/*'
          - standalone/**/*
          - static/**/*
          - required-server-files.json
          - server/**/*
          - static/**/*
          - ../public/**/*
          - next.config.js
          - package.json
          - .env
      cache:
        paths:
          - node_modules/**/*
          - .next/cache/**/*
  EOT

  # Environment variables
  environment_variables = {
    NODE_VERSION = "18.17.0"
    AMPLIFY_MONOREPO_APP_ROOT = "/"
    
    # Enable verbose logging
    AMPLIFY_DIFF_DEPLOY = "false"
    AMPLIFY_CACHE_DISABLE = "true"
    DEBUG = "*"

    # Auth0 Configuration
    # Secret must be at least 32 bytes long for session security
    AUTH0_SECRET = var.auth0_secret
    AUTH0_BASE_URL = "https://dev-app.${var.domain_name}"
    AUTH0_ISSUER_BASE_URL = var.auth0_issuer_base_url
    AUTH0_CLIENT_ID = var.auth0_client_id
    AUTH0_CLIENT_SECRET = var.auth0_client_secret
    AUTH0_CALLBACK_URL="https://dev-app.cypherapay.com/api/auth/callback"
    AUTH0_LOGOUT_URL="https://dev-app.cypherapay.com"
    
    # Cookie and Session Configuration - Cookie settings depend on AUTH0_SECRET for signing
    AUTH0_COOKIE_DOMAIN = "dev-app.${var.domain_name}"
    AUTH0_COOKIE_SECURE = "true"
    AUTH0_COOKIE_SAME_SITE = "lax"
    AUTH0_COOKIE_PATH = "/"
    AUTH0_COOKIE_HTTP_ONLY = "true"
    
    # Session Configuration - Uses AUTH0_SECRET for encryption
    AUTH0_SESSION_ABSOLUTE_DURATION = "86400"
    AUTH0_SESSION_NAME = "appSession"
    
    # Auth0 URLs and Scopes
    AUTH0_REDIRECT_URI = "https://dev-app.${var.domain_name}/api/auth/callback"
    AUTH0_POST_LOGOUT_REDIRECT_URI = "https://dev-app.${var.domain_name}"
    AUTH0_SCOPE = "openid profile email"
    
    # PKCE Configuration - Requires proper session management with AUTH0_SECRET
    AUTH0_RESPONSE_TYPE = "code"
    AUTH0_CODE_CHALLENGE_METHOD = "S256"
    AUTH0_PKCE = "true"
    
    # State Management - Uses AUTH0_SECRET for cookie encryption
    AUTH0_STATE_STORE = "cookie"
    AUTH0_COOKIE_SECRET = var.auth0_secret  # Add explicit cookie secret
    
    # Additional Security Settings
    AUTH0_ENABLE_TELEMETRY = "false"
    AUTH0_SECURE_COOKIES = "true"
    
    # Advanced Settings
    AUTH0_CLOCK_TOLERANCE = "60"
    AUTH0_MAX_AGE = "300"
    AUTH0_VERIFY_CLIENT_CERTIFICATES = "true"
  }

  iam_service_role_arn = aws_iam_role.amplify_role.arn
}

locals {
  app_id = aws_amplify_app.next_app.id
  log_group_name = "/aws/amplify/${aws_amplify_app.next_app.id}"
}

# Create CloudWatch Log Group for Amplify
resource "aws_cloudwatch_log_group" "amplify_logs" {
  name              = local.log_group_name
  retention_in_days = 14
}

# Create the dev branch
resource "aws_amplify_branch" "dev" {
  app_id      = aws_amplify_app.next_app.id
  branch_name = var.branch_name
  framework   = "Next.js - SSR"
  stage       = "DEVELOPMENT"

  # Enable logging for the branch
  enable_performance_mode = true
  enable_auto_build      = true
}

# Create domain association
resource "aws_amplify_domain_association" "domain" {
  app_id      = aws_amplify_app.next_app.id
  domain_name = var.domain_name
  wait_for_verification = false

  # Sub-domain configuration for dev environment
  sub_domain {
    branch_name = aws_amplify_branch.dev.branch_name
    prefix      = "dev-app"
  }
}

# Create IAM role for Amplify
resource "aws_iam_role" "amplify_role" {
  name = "${var.app_name}-amplify-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "amplify.amazonaws.com"
        }
      }
    ]
  })
}

# Create IAM policy for CloudWatch logging
resource "aws_iam_role_policy" "amplify_logging_policy" {
  name = "${var.app_name}-amplify-logging-policy"
  role = aws_iam_role.amplify_role.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogGroup",
          "logs:CreateLogStream",
          "logs:PutLogEvents",
          "logs:DescribeLogGroups",
          "logs:DescribeLogStreams"
        ]
        Resource = [
          "arn:aws:logs:${var.aws_region}:${var.aws_account_id}:log-group:${local.log_group_name}:*",
          "arn:aws:logs:${var.aws_region}:${var.aws_account_id}:log-group:${local.log_group_name}"
        ]
      }
    ]
  })
} 