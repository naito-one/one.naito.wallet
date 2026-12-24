---
name: migrations
description: Change the backend's or the app's database schema and write its migrations, following the project's migration policy. Use before adding, renaming or dropping a table or column, adding a synced table, writing a custom migration, regenerating migrations, or compacting the local migrations.
---

# Migrations

## Load

Read `docs/development/database.md` in full, and `docs/living/database-transitions.md`. They hold the policy, the commands and the reset procedures. This skill adds what they leave to the agent.

## Where the change goes

A change to wallet data usually touches both schemas:

- A new value goes only in `frontend/app/db/schema.ts`, since on the server it lives inside `payload`.
- A new table goes in both, with a registration on each side, in `backend/sync/tables/` and `frontend/app/sync/registry.ts`.
- A new foreign key goes only in the server's schema, since the client schema has no constraints beyond primary keys.
- A new table that Grafana reads needs its grant in a new migration, as `docs/development/dashboards.md` describes.

`backend/db/migrations/0001_triggers.sql` and `frontend/app/db/migrations/0001_triggers.sql` are custom. They install the sync triggers with PL/pgSQL loops over a table-name array. A new synced table needs the same loops run over its name, in a new custom migration on each side.

## Generating

- A column or table rename makes `drizzle-kit generate` ask whether it is a rename or a drop and add, which you can't answer. Finish the rest of the work, then tell the user to run the generate command themselves.
- A rename or a drop takes two releases. The first gets an entry in `database-transitions.md`, and the change that removes the column or table deletes that entry.
- A change to the client schema reaches the SDK, which exports it. Run the SDK's typecheck and tests, and add a changelog entry under `### Breaking changes in the SDK`.

## Resets

When you regenerate or rewrite migrations, tell the user which resets it implies. Never reset a deployed database. `encore db reset` on the local one is fine, then check the result by querying the database directly rather than trusting the log.

## Checking

Run `frontend/app/db/migrate.test.ts` and `releaseFixture.test.ts` after a frontend migration, and `encore test` from `backend/` after a backend one.
