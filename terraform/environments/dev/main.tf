terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "4.67.0"
    }
  }
}

provider "aws" {
  region = "us-east-1"
  
  # Remove validation skips as they might be causing issues
  default_tags {
    tags = {
      Environment = "dev"
      Project     = "cyphera-web"
    }
  }
}

module "amplify" {
  source = "../../modules/amplify"
  
  app_name        = var.app_name
  repository_url  = var.repository_url
  branch_name     = var.branch_name
  github_app_id   = var.github_app_id
  aws_account_id  = var.aws_account_id
  
  # Auth0 Configuration
  auth0_secret           = var.auth0_secret
  auth0_issuer_base_url  = var.auth0_issuer_base_url
  auth0_client_id        = var.auth0_client_id
  auth0_client_secret    = var.auth0_client_secret
  auth0_cookie_domain    = var.auth0_cookie_domain
  auth0_base_url         = var.auth0_base_url
  
  environment_variables = var.environment_variables
  domain_name             = "cypherapay.com"
} 