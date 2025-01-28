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
  
  app_name        = "cyphera-web"
  repository_url  = "https://github.com/CypheraCorp/cyphera-web"
  branch_name     = "dev"
  github_app_id   = "d3guikbiqlauc7"  # Replace this with your actual GitHub App ID
  aws_account_id  = "699475955358"
  
  environment_variables = {
    NODE_ENV = "production"
  }
} 