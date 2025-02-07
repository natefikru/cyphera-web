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
            - pnpm run build
            - echo "AUTH0_SECRET=$AUTH0_SECRET" >> .env
            - echo "AUTH0_BASE_URL=$AUTH0_BASE_URL" >> .env
            - echo "AUTH0_ISSUER_BASE_URL=$AUTH0_ISSUER_BASE_URL" >> .env
            - echo "AUTH0_CLIENT_ID=$AUTH0_CLIENT_ID" >> .env
            - echo "AUTH0_CLIENT_SECRET=$AUTH0_CLIENT_SECRET" >> .env
            - echo "AUTH0_COOKIE_DOMAIN=$AUTH0_COOKIE_DOMAIN" >> .env
            - echo "CYPHERA_API_KEY=$CYPHERA_API_KEY" >> .env
            - echo "CYPHERA_API_URL=$CYPHERA_API_URL" >> .env
            - cp .env .next/.env
      artifacts:
        baseDirectory: .next
        files:
          - '**/*'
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
    AUTH0_SECRET = var.auth0_secret
    AUTH0_BASE_URL = "https://dev-app.${var.domain_name}"
    AUTH0_ISSUER_BASE_URL = var.auth0_issuer_base_url
    AUTH0_CLIENT_ID = var.auth0_client_id
    AUTH0_CLIENT_SECRET = var.auth0_client_secret
    AUTH0_COOKIE_DOMAIN = "dev-app.${var.domain_name}"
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