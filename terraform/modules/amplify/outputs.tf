output "app_id" {
  description = "ID of the Amplify app"
  value       = aws_amplify_app.next_app.id
}

output "app_default_domain" {
  description = "Default domain of the Amplify app"
  value       = aws_amplify_app.next_app.default_domain
}

output "app_branch_url" {
  description = "URL of the deployed branch"
  value       = "${aws_amplify_app.next_app.default_domain}/${aws_amplify_branch.dev.branch_name}"
} 