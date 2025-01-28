variable "github_token" {
  description = "GitHub Personal Access Token (will be prompted)"
  type        = string
  sensitive   = true
}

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