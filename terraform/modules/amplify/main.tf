resource "aws_amplify_app" "next_app" {
  name         = var.app_name
  repository   = var.repository_url
  platform     = "WEB"
  enable_auto_branch_creation = false
  enable_branch_auto_deletion = false

  # GitHub App authentication is handled through the AWS Console
  # The GitHub App installation will automatically configure the repository access

  # Build settings
  build_spec = <<-EOT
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
            - pnpm run export
      artifacts:
        baseDirectory: out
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
  }
}

# Create the dev branch
resource "aws_amplify_branch" "dev" {
  app_id      = aws_amplify_app.next_app.id
  branch_name = var.branch_name
  framework   = "Next.js - SSR"
  stage       = "DEVELOPMENT"
} 