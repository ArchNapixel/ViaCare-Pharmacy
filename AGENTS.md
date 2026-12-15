<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Workflow Rules

- **Plan Before Implementing (Approval Required):** Whenever the user requests changes or prompts for work that modifies the project, first create and present a clear plan with the orchestrator/planner and wait for the user's explicit approval before making any edits or executing changes.
- **No Automatic Commits or Pushes:** Never run `git commit` or `git push` automatically. The user handles all Git commits and pushes manually.
- **Recommend a Commit Message:** After every completed change, recommend a clear commit message for the user (using Conventional Commits format, e.g., `feat: ...`, `fix: ...`, `chore: ...`, `docs: ...`).
- **Assume Prior Changes Are Committed:** Assume all previously completed changes have already been committed by the user unless told otherwise; only suggest a commit message scoped to the newly completed change.
