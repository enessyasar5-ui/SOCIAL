# AGENTS.md

Use this file as a short map, not as an encyclopedia.

## Repository intent

This repo is a backend-first social/events/transport product that is being prepared for rapid AI-assisted iteration. Optimize for clarity, small safe changes, and easy handoff.

## Where to look first

0. `docs/claude-handoff.md` (current state, security invariants, how to test)
1. `README.md`
2. `docs/architecture.md`
3. `docs/api-surface.md`
4. `docs/ai-handoff.md`
5. `docs/design-tokens.md`
6. `docs/roadmap.md`

## Working rules

- Keep MySQL as the primary database.
- Use Java 21.
- Keep secrets out of source files.
- Prefer adding DTOs and docs over expanding direct entity exposure.
- Keep backend changes scoped and verifiable.
- Respect the UI palette in `docs/design-tokens.md`.

## Commands

Windows PowerShell:

```powershell
.\scripts\maven.ps1 clean compile
.\scripts\run-backend.ps1
```

## Current priorities

1. Improve API contracts and replace direct entity payloads.
2. Add smoke tests and API discoverability.
3. Tighten frontend empty states, walkthrough polish, and edge-case handling.
4. Prepare a reliable investor-demo script.

## Known gaps

- Limited test coverage.
- Some controllers still accept entities directly.
- Frontend exists under `frontend`, and route responses already include coordinates for map rendering.
