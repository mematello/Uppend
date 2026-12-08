## Project Context
Uppend is an AI-powered job application tracker built as a public multi-tenant SaaS by one developer. It uses the Next.js App Router, Supabase (PostgreSQL, Auth, Storage) for the backend and database, and the Gemini API for intelligent data extraction and resume matching.

## Before Starting Any Task
- **Read `docs/schema.md` and `docs/prompts.md`** to understand the current state of the database and AI prompts. Do not assume prior session context is still accurate.
- **For any UI/visual task also read `docs/design.md` and follow it; changes to the visual language must update `docs/design.md` in the same task.**

## Standing Rules
- **No Direct SQL Execution**: Never execute SQL migrations directly against the live Supabase project. Generate the migration file and stop; the human runs it manually in the Supabase SQL editor.
- **Protect AI Routes**: Never modify `/api/extract` or `/api/match` route logic as a side effect of an unrelated task. These are sensitive, heavily tested paths. (For the `#56`–`#61` performance series, see `docs/decisions.md` `[2026-12-08]` for the owner-approved sensitive-file scope.)
- **Client Usage**: Server-side Supabase access should use the standard server client (RLS-respecting) by default. Only use the service-role client (`lib/supabase/serviceClient.ts`) when a task explicitly requires bypassing RLS, and say so explicitly when proposing a plan that does.
- **Data Scoping**: Every new API route handling user data must scope queries to the authenticated user explicitly, even where RLS also enforces it (belt and suspenders).
- **Schema Changes**: When a plan involves a schema change, state it as an open question for approval rather than assuming it's fine, per our established workflow.
- **Grants on New Objects**: Every migration that creates a table, view, sequence or function must explicitly `REVOKE ALL FROM anon, authenticated` and `GRANT` only what the app needs, and the task must verify effective privileges with `has_table_privilege` / `aclexplode`; `supabase_admin` default ACLs cannot be changed from the SQL editor (`42501`) so do not rely on defaults.
- **UI Tasks**: Purely presentational/UI tasks should not touch data-fetching, API routes, or RLS logic unless explicitly asked.
- **Verification/Testing**: Verification/testing tasks must use synthetic or seed test data, never real user data pulled via service_role or any RLS-bypassing method, even for validation purposes. Service-role use requires explicit proposal and approval BEFORE the action, not disclosure after. Report raw terminal output verbatim. If output is cut off, write it to a file and show it in chunks. Never reconstruct, summarize or complete command output. Never commit log or output files.
- **Evidence Verification**: Any code, line number, count or before/after in a report must come from a command run in the same block; otherwise label it UNVERIFIED. Merge evidence comes from the owner's terminal.
- **Output Discipline**: Verification blocks contain raw command output only. Do not write headers, explanations, placeholders or edited tables inside them; explanations go after the block. UNVERIFIED applies to anything not shown by a command in the same block.
- **No Merge or Push Without Approval**: Never merge into main or push to any remote without explicit prior approval, even when tests pass. Present the diff and test output first.
- **No Local History Rewrites After Review**: Don't reset, amend, or rebase commits that have already been shown for review. Add follow-up commits instead.
- **No Git History Rewrites**: Never perform git rebase, git commit --amend on pushed or unpushed commits, squash-merges that erase commit history, or force-pushes, without explicit prior approval — even to remove commits related to a mistake or incident. Incidents should be documented (via a normal revert or follow-up commit) not erased from history. Fixes go in new commits.
- **Issue Closure**: File the issue before branching with all project fields set (`Status`, `Area`, `Size`, `Urgency`) and cite the number in the branch and commits; keep project `Status` current. Close a GitHub issue only after the owner confirms merge, push and any applied migration. Close with `gh issue close N --repo mematello/Uppend --comment` citing the merge hash, listing what changed, merge hash, verification (`VERIFIED` vs `UNVERIFIED`), measurements before/after, rollback, and follow-ups; verify with `gh issue view`, set project Status to Done. Never close on code or commits alone; if `gh` is unavailable, print the exact commands.

## Workflow
- Always produce an implementation plan before writing code, for review and approval. No direct-to-code changes on non-trivial tasks.

## Rule Maintenance
- Keep this file itself updated only when our actual working rules change. Don't let it drift into aspirational rules we don't really follow.
