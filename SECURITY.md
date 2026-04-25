# Security Policy

## Supported versions

This project is in pre-launch development. Only the current `main` branch
receives security updates.

## Reporting a vulnerability

If you believe you have found a security issue in Handpick, please do not
open a public issue. Instead, send a private report to the maintainer.

Include, where possible:

- A description of the issue and its impact
- Steps to reproduce
- Any proof-of-concept code or logs

You can expect an initial acknowledgment within five business days. We will
work with you on a remediation timeline before any public disclosure.

## Scope

In scope:

- Authentication and session handling
- Row-level security policies in Supabase migrations
- Input validation on public routes and API endpoints
- Rate limiting and abuse prevention
- Any leakage of credentials or personal data

Out of scope:

- Denial-of-service via traffic flooding
- Social engineering of maintainers or users
- Vulnerabilities in third-party dependencies already reported upstream
