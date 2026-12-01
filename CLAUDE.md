# CLAUDE.md

Start with `docs/claude-handoff.md` (current state, invariants, tests), then `AGENTS.md` and the documents it references.

## Project intent

This is a backend-first Spring Boot product for events, reservations, subscriptions, and shared transport. Optimize for fast iteration, safe changes, and easy handoff.

## Rules

- Keep MySQL.
- Use Java 21.
- Do not hardcode secrets.
- Respect `docs/design-tokens.md`.
- Prefer DTOs over exposing entities.
- Keep tasks small and verifiable.

## Read next

1. `README.md`
2. `docs/architecture.md`
3. `docs/api-surface.md`
4. `docs/ai-handoff.md`
5. `docs/roadmap.md`
