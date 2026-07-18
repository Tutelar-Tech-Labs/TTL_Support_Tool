# Archived one-off scripts

This folder holds historical, ad-hoc scripts that were used to evolve the MySQL schema and
data before a real migration system existed. They are **frozen for reference only** — none
of them are imported or run by the application (`server.js`, routes, controllers). Do not
wire them back into the app; do not assume they are safe to re-run against the current
database (most were written to run exactly once, against the state of the DB at the time).

For any new schema change, add a numbered file to `backend/migrations/` and run
`npm run migrate` instead. See `backend/migrations/README.md`.

## Rough grouping (by filename prefix)

- `add_*`, `alter_*`, `create_*` — added columns/tables
- `fix_*`, `patch_*`, `migrate_*`, `migration_*`, `update_*`, `force_*`, `restore_*`, `ensure_*` — schema or data corrections/backfills
- `check_*`, `debug_*`, `inspect_*`, `list_*`, `verify_*`, `audit_*`, `find_*` — read-only diagnostic/inspection tools, safe to read but not part of any workflow
- `test_*` — one-off connectivity checks (DB, Mongo, mail, imports)
- `seed_*` — data seeding (e.g. holiday calendars)
- `manual_restore.sql` — a raw SQL snippet, not a script

## Flagged as destructive

`clear_db.js` performs destructive operations. Do not run it against any database you care
about without reading it first.
