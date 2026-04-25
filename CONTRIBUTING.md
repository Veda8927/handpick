# Contributing

Thanks for your interest in Handpick. This document describes the workflow,
coding standards, and review expectations for this repository.

## Development setup

See [`README.md`](README.md) for prerequisites, install steps, and how to
configure a local environment.

## Workflow

1. Open or comment on an issue before starting non-trivial work.
2. Create a branch off `main` named `feat/<short-name>`, `fix/<short-name>`,
   or `chore/<short-name>`.
3. Keep pull requests small and focused. One concern per PR.
4. Rebase on `main` before requesting review. Avoid merge commits in feature
   branches.

## Commit messages

Follow Conventional Commits. Examples:

- `feat(provider): add availability calendar`
- `fix(auth): reject expired sessions on refresh`
- `chore(deps): bump next to 15.5.14`

Subject line under 72 characters. Explain the why in the body if it is not
obvious from the diff.

## Coding standards

- TypeScript is strict. No `any`.
- Server components by default. Add `"use client"` only when the component
  requires browser APIs or interactivity.
- All persistent data goes through Supabase. Do not use `localStorage` for
  state that should survive across devices.
- Import the app name from `src/config/app.ts`. Do not hardcode the product
  name anywhere else.
- Use Tailwind utility classes. Extend shadcn/ui components, do not replace
  them.
- Comments should be short and explain why, not what.

## Tests

- Unit tests with Vitest live alongside the code they cover (`*.test.ts`).
- End-to-end tests with Playwright live under `e2e/`.
- Run `npm run lint && npm run test:run` before opening a PR.

## Pull request checklist

- [ ] Tests added or updated
- [ ] `npm run lint` passes
- [ ] `npm run test:run` passes
- [ ] README, CHANGELOG, or docs updated if user-visible behavior changed
- [ ] No secrets, credentials, or personal data in the diff

## Code of conduct

All contributors are expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
