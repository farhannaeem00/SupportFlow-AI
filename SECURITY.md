# Security Policy

## Reporting

Please report suspected vulnerabilities privately through GitHub's private vulnerability reporting feature, if enabled, or contact the maintainer through their GitHub profile. Do not publish credentials, customer records, or exploit details in public issues.

## Handling credentials and customer data

- Keep real `.env` files, API keys, database credentials, JWT secrets, SMTP passwords, and webhook encryption keys out of source control.
- Store deployment secrets in the hosting platform's secret manager.
- Use synthetic customer conversations and documents for development and testing.
- Review the AI provider's data handling terms before sending customer content.
- Restrict access to uploads, vector-store data, logs, exports, and backups.
- Use HTTPS, least-privilege credentials, backups, and monitoring in deployed environments.
- Treat AI-generated replies as suggestions requiring human review.

## Scope

This policy is guidance for the project and is not a claim that the application has undergone an independent security audit or production penetration test.
