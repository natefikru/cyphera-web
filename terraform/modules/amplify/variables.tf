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