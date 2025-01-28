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
  }

  iam_service_role_arn = aws_iam_role.amplify_role.arn
}

locals {
  app_id = split("/", aws_amplify_app.next_app.id)[1]
  log_group_name = "/aws/amplify/${local.app_id}"
}

# Create CloudWatch Log Group for Amplify
resource "aws_cloudwatch_log_group" "amplify_logs" {
  name              = local.log_group_name
  retention_in_days = 14
}

# Add a delay after app creation
resource "time_sleep" "wait_for_branch_deletion" {
  depends_on = [aws_amplify_app.next_app]
  create_duration = "60s"
}

# Create the dev branch
resource "aws_amplify_branch" "dev" {
  depends_on = [time_sleep.wait_for_branch_deletion]
  app_id      = aws_amplify_app.next_app.id
  branch_name = var.branch_name
  framework   = "Next.js - SSR"
  stage       = "DEVELOPMENT"

  # Enable logging for the branch
  enable_performance_mode = true
  enable_auto_build      = true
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