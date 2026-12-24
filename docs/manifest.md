# Documentation Manifest

This manifest tracks the repository's documentation files (the memory layer), their purpose, and their approximate token footprint to help manage context windows.
(Note: Token sizes are estimated as byte count divided by 4).

| File Path | Purpose | Rough Token Size | Last Updated |
| :--- | :--- | :--- | :--- |
| `README.md` | Main project entry point and setup instructions. | ~3,004 | 2026-12-23 |
| `AGENTS.md` | System prompt rules and constraints for AI agents. | ~1,228 | 2026-12-08 |
| `docs/current_state.md` | Current project status, release evidence, and active tasks. | ~17,830 | 2026-12-23 |
| `docs/manifest.md` | This file; index and token budget of all documentation. | ~488 | 2026-12-23 |
| `docs/project_overview.md` | High-level summary of the product and its goals. | ~349 | 2026-08-25 |
| `docs/architecture.md` | System architecture, core patterns, public crawler policy, and rollback procedures. | ~7,037 | 2026-12-23 |
| `docs/design.md` | Uppend's visual language, design tokens, and public social card. | ~18,712 | 2026-12-23 |
| `docs/schema.md` | Database schemas, RLS policies, and Postgres functions. | ~4,592 | 2026-12-20 |
| `docs/changelog.md` | Append-only log of shipped work and verification results. | ~30,833 | 2026-12-23 |
| `docs/decisions.md` | Append-only log of architectural and technical trade-offs. | ~48,738 | 2026-12-23 |
| `docs/prompts.md` | AI extraction and matching prompt templates. | ~1,384 | 2026-12-07 (Session 40) |
| `docs/archive/sessions/2026-08-19-context_handoff.md` | Archived context from previous sessions. | ~270 | 2026-08-19 |

## New files added in Session 33

| File Path | Purpose |
| :--- | :--- |
| `components/onboarding/OnboardingBackdrop.tsx` | Purely decorative ruled-paper backdrop (faint 32px grid on `--paper` using `--hairline-subtle`). `aria-hidden`, no state, no data fetching, no focusable children. `absolute inset-0 overflow-hidden pointer-events-none select-none`. |
