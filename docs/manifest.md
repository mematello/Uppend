# Documentation Manifest

This manifest tracks the repository's documentation files (the memory layer), their purpose, and their approximate token footprint to help manage context windows.
(Note: Token sizes are estimated as byte count divided by 4).

| File Path | Purpose | Rough Token Size | Last Updated |
| :--- | :--- | :--- | :--- |
| `README.md` | Main project entry point and setup instructions. | ~2,962 | 2026-12-20 |
| `AGENTS.md` | System prompt rules and constraints for AI agents. | ~1,228 | 2026-12-08 |
| `docs/current_state.md` | Single source of truth for current project status and active tasks. | ~15,340 | 2026-12-20 |
| `docs/manifest.md` | This file; index and token budget of all documentation. | ~494 | 2026-12-20 |
| `docs/project_overview.md` | High-level summary of the product and its goals. | ~355 | 2026-08-25 |
| `docs/architecture.md` | System architecture, tech stack, and core patterns. | ~4,497 | 2026-12-20 |
| `docs/design.md` | Single source of truth for Uppend's visual language and tokens. | ~17,770 | 2026-12-20 |
| `docs/schema.md` | Database schemas, RLS policies, and Postgres functions. | ~4,592 | 2026-12-20 |
| `docs/changelog.md` | Append-only log of shipped work and resolved issues. | ~27,148 | 2026-12-20 |
| `docs/decisions.md` | Append-only log of architectural and technical trade-offs. | ~44,734 | 2026-12-20 |
| `docs/prompts.md` | AI extraction and matching prompt templates. | ~1,384 | 2026-12-07 (Session 40) |
| `docs/archive/sessions/2026-08-19-context_handoff.md` | Archived context from previous sessions. | ~270 | 2026-08-19 |

## New files added in Session 33

| File Path | Purpose |
| :--- | :--- |
| `components/onboarding/OnboardingBackdrop.tsx` | Purely decorative ruled-paper backdrop (faint 32px grid on `--paper` using `--hairline-subtle`). `aria-hidden`, no state, no data fetching, no focusable children. `absolute inset-0 overflow-hidden pointer-events-none select-none`. |
