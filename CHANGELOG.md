# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial public release of the Handpick codebase.
- Supabase schema with row-level security across 21 tables and 15 migrations.
- Public pages: home, browse, provider profile, booking flow.
- Customer account: profile, favorites, ratings, settings.
- Provider dashboard: profile, photos, services, availability, calendar,
  bookings, earnings, reviews.
- Admin portal: approvals, providers, customers, bookings, reviews, flags,
  taxonomy, reports.
- Auth: email/password and Google OAuth, rate limiting, account deactivation.
- Shift-based scheduling with weekly hours, exceptions, and travel pricing.
- Transactional email via Resend.
- Vitest unit tests and Playwright end-to-end suite.
