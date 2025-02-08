variable "app_name" {
  description = "Name of the Amplify app"
  type        = string
}

variable "repository_url" {
  description = "GitHub repository URL"
  type        = string
}

variable "branch_name" {
  description = "Branch to deploy"
  type        = string
  default     = "dev"
}

variable "environment_variables" {
  description = "Environment variables for the Amplify app"
  type        = map(string)
  default     = {}
}

variable "github_app_id" {
  description = "GitHub App ID from AWS Amplify GitHub App installation"
  type        = string
}

variable "aws_region" {
  description = "AWS region where resources will be created"
  type        = string
  default     = "us-east-1"
}

variable "aws_account_id" {
  description = "AWS account ID"
  type        = string
}

# Auth0 Variables
variable "auth0_secret" {
  description = "Auth0 secret for cookie signing"
  type        = string
  sensitive   = true
}

variable "auth0_issuer_base_url" {
  description = "Auth0 issuer base URL"
  type        = string
}

variable "auth0_client_id" {
  description = "Auth0 client ID"
  type        = string
}

variable "auth0_client_secret" {
  description = "Auth0 client secret"
  type        = string
  sensitive   = true
}

variable "domain_name" {
  description = "The domain name to associate with the Amplify app (e.g., cypherapay.com)"
  type        = string
}

variable "auth0_cookie_domain" {
  description = "Auth0 cookie domain"
  type        = string
}

variable "auth0_base_url" {
  description = "Auth0 base URL"
  type        = string
}