terraform {
  backend "s3" {
    bucket         = "cyphera-terraform-state"
    key            = "cyphera-web/dev/terraform.tfstate"
    region         = "us-east-1"
    encrypt        = true
    dynamodb_table = "terraform-state-lock"
  }
} 