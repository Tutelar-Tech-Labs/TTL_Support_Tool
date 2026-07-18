# Migrations

Real, tracked schema migrations for the MySQL database (`ttl_support_tool`), replacing the
old pattern of loose one-off scripts (now archived in `backend/scripts_archive/`).

## Writing a migration

Add a new `.sql` file named `NNNN_short_description.sql`, using the next zero-padded
sequence number (e.g. `0001_add_phone_to_users.sql`). One logical change per file. Files run
in filename order.

```sql
ALTER TABLE users ADD COLUMN phone VARCHAR(20) AFTER email;
```

## Running migrations

```
cd backend
npm run migrate
```

This applies every `.sql` file in this folder that hasn't been run yet, and records each
applied filename in a `schema_migrations` table (created automatically on first run). Safe
to run repeatedly — already-applied migrations are skipped.

## Notes

- The database already reflects everything done by the archived scripts in
  `backend/scripts_archive/` — that history is not replayed here. This folder starts clean;
  only changes made *after* this system was introduced are tracked.
- Migrations are not automatically reversible. If you need to undo one, write a new
  migration that undoes the change.
